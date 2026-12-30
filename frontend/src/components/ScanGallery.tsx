import { useEffect, useRef, useState } from "react";
import { Enums, RenderingEngine, cache, init as initCore, utilities, type Types } from "@cornerstonejs/core";
import dicomImageLoader from "@cornerstonejs/dicom-image-loader";
import dicomParser from "dicom-parser";
import { getCaseImages, getScanImageUrl, type CaseImage } from "../services/api";

interface Slice {
  id: number;
  result: CaseImage["result"];
  imageId: string;
  position: number;
}

const windows = {
  brain: { label: "Nhu mô não", width: 80, center: 40 },
  subdural: { label: "Dưới màng cứng", width: 200, center: 80 },
  bone: { label: "Xương", width: 2800, center: 600 },
};
type WindowName = keyof typeof windows;

const subtypes = [
  ["epidural", "Ngoài màng cứng (epidural)"],
  ["intraparenchymal", "Trong nhu mô (intraparenchymal)"],
  ["intraventricular", "Trong não thất (intraventricular)"],
  ["subarachnoid", "Dưới nhện (subarachnoid)"],
  ["subdural", "Dưới màng cứng (subdural)"],
] as const;

function ProbabilityTable({ result }: { result: NonNullable<CaseImage["result"]> }) {
  const rows: [string, number | null][] = [
    ["Bất kỳ xuất huyết (any)", result.confidence],
    ...subtypes.map(([key, label]): [string, number | null] => [label, result[key]]),
  ];

  return (
    <table className="w-full">
      <caption className="sr-only">Xác suất từng loại xuất huyết của lát đang xem</caption>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t border-[#1a2e4a]">
            <th scope="row" className="py-2 pr-3 text-left font-normal text-[#e8edf5]">{label}</th>
            <td className="w-2/5 py-2">
              <div className="h-2 overflow-hidden rounded-full bg-[#1a2e4a]">
                <div className="h-full rounded-full bg-[#0ea5e9]" style={{ width: `${(value ?? 0) * 100}%` }} />
              </div>
            </td>
            <td className="w-20 py-2 pl-3 text-right font-mono-data text-[#94aec8]">
              {value == null ? "—" : `${(value * 100).toFixed(2)}%`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

let setup: Promise<void> | undefined;
function initCornerstone() {
  setup ??= Promise.resolve(initCore()).then(() => { dicomImageLoader.init(); });
  return setup;
}

// Where the slice sits along the scan axis, falling back to its instance number.
function slicePosition(bytes: Uint8Array): number {
  const data = dicomParser.parseDicom(bytes, { untilTag: "x7fe00010" });
  const origin = data.string("x00200032")?.split("\\").map(Number);
  const axes = data.string("x00200037")?.split("\\").map(Number);
  if (origin?.length === 3 && axes?.length === 6) {
    const [a, b, c, d, e, f] = axes;
    return origin[0] * (b * f - c * e) + origin[1] * (c * d - a * f) + origin[2] * (a * e - b * d);
  }
  return data.intString("x00200013") ?? 0;
}

async function loadSlice(image: CaseImage, signal: AbortSignal): Promise<Slice | null> {
  try {
    const res = await fetch(getScanImageUrl(image.id), { credentials: "include", signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    const position = slicePosition(new Uint8Array(await blob.arrayBuffer()));
    if (signal.aborted) return null;
    const imageId = `wadouri:${URL.createObjectURL(blob)}`;
    return { id: image.id, result: image.result, imageId, position };
  } catch {
    return null; // not a readable DICOM file
  }
}

export default function ScanGallery({ caseId }: { caseId: number }) {
  const [slices, setSlices] = useState<Slice[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [progress, setProgress] = useState("Đang tải…");
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [windowName, setWindowName] = useState<WindowName>("brain");
  const [viewport, setViewport] = useState<Types.IStackViewport | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [heatmapUrl, setHeatmapUrl] = useState("");
  // Width / height of the slice on screen, so boxes line up with the picture.
  const [aspect, setAspect] = useState(1);
  const element = useRef<HTMLDivElement>(null);

  // Download every slice, then order them anatomically.
  useEffect(() => {
    const controller = new AbortController();
    let loaded: Slice[] = [];
    setSlices(null); setSkipped(0); setError(""); setIndex(0); setProgress("Đang tải…");

    (async () => {
      await initCornerstone();
      const images = await getCaseImages(caseId);
      for (let start = 0; start < images.length && !controller.signal.aborted; start += 6) {
        const batch = await Promise.all(images.slice(start, start + 6).map(i => loadSlice(i, controller.signal)));
        loaded.push(...batch.filter((s): s is Slice => s !== null));
        setProgress(`Đang tải ${Math.min(start + 6, images.length)}/${images.length} ảnh…`);
      }
      if (controller.signal.aborted) return;
      loaded = [...loaded].sort((a, b) => a.position - b.position);
      setSkipped(images.length - loaded.length);
      setSlices(loaded);
    })().catch((e: unknown) => {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Không tải được danh sách ảnh");
    });

    return () => {
      controller.abort();
      loaded.forEach(s => URL.revokeObjectURL(s.imageId.slice("wadouri:".length)));
      cache.purgeCache();
    };
  }, [caseId]);

  // Create the viewport once there is something to show.
  useEffect(() => {
    const node = element.current;
    if (!node || !slices?.length) return;
    let cancelled = false;
    const engineId = `case-${caseId}`;
    const engine = new RenderingEngine(engineId);
    engine.enableElement({ viewportId: "slices", element: node, type: Enums.ViewportType.STACK });
    const stack = engine.getViewport("slices") as Types.IStackViewport;
    stack.setStack(slices.map(s => s.imageId))
      .then(() => { if (!cancelled) setViewport(stack); })
      .catch(() => { if (!cancelled) setError("Không hiển thị được ảnh DICOM"); });

    const resize = new ResizeObserver(() => engine.resize(true, true));
    resize.observe(node);
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      setIndex(i => Math.max(0, Math.min(slices.length - 1, i + Math.sign(event.deltaY))));
    };
    node.addEventListener("wheel", wheel, { passive: false });

    return () => {
      cancelled = true;
      resize.disconnect();
      node.removeEventListener("wheel", wheel);
      setViewport(null);
      engine.destroy();
    };
  }, [slices, caseId]);

  // Show the chosen slice with the chosen window.
  useEffect(() => {
    if (!viewport) return;
    const { width, center } = windows[windowName];
    void viewport.setImageIdIndex(index).then(() => {
      viewport.setProperties({ voiRange: utilities.windowLevel.toLowHighRange(width, center) });
      viewport.render();
      const dims = viewport.getImageData()?.dimensions;
      if (dims && dims[0] > 0 && dims[1] > 0) setAspect(dims[0] / dims[1]);
    }).catch(() => setError("Không hiển thị được lát này"));
  }, [viewport, index, windowName]);

  const slice = slices?.[index];
  const result = slice?.result;

  // Heatmaps are PNG files, fetched only when asked for.
  useEffect(() => {
    setHeatmapUrl("");
    if (!showHeatmap || !slice?.result?.hasHeatmap) return;
    const controller = new AbortController();
    let url = "";
    fetch(`${getScanImageUrl(slice.id)}/heatmap`, { credentials: "include", signal: controller.signal })
      .then(res => (res.ok ? res.blob() : Promise.reject(new Error())))
      .then(blob => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setHeatmapUrl(url);
      })
      .catch(() => undefined);
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [showHeatmap, slice]);

  return (
    <section className="space-y-4 rounded-xl border border-[#1a2e4a] bg-[#0b1229] p-6 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="font-mono-data font-semibold tracking-wider text-[#64849e]">
          TRÌNH XEM ẢNH CT DICOM{slices ? ` · ${slices.length} LÁT` : ""}
        </div>
        {slices && slices.length > 0 && slice && (
          <span className="rounded-full border border-[#0ea5e9]/25 bg-[#0ea5e9]/10 px-2.5 py-0.5 font-mono-data text-[11px] font-semibold text-[#0ea5e9]">
            Lát {index + 1} / {slices.length}
          </span>
        )}
      </div>
      {error && <p className="rounded-xl border border-[#ef4444]/30 bg-[#ef4444]/5 px-3.5 py-2.5 text-[#ef4444]">{error}</p>}
      {!error && !slices && (
        <div className="flex items-center gap-2.5 text-[#64849e]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0ea5e9]/30 border-t-[#0ea5e9]" />
          <span>{progress}</span>
        </div>
      )}
      {skipped > 0 && <p className="text-[#f97316]">{skipped} ảnh không tải được hoặc không phải DICOM.</p>}
      {slices?.length === 0 && skipped === 0 && <p className="text-[#64849e]">Ca này chưa có ảnh scan.</p>}

      {slices && slices.length > 0 && slice && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(windows) as WindowName[]).map(name => (
              <button
                key={name}
                type="button"
                aria-pressed={name === windowName}
                onClick={() => setWindowName(name)}
                className={`rounded-xl border px-3.5 py-1.5 font-semibold transition-all ${
                  name === windowName
                    ? "border-[#0ea5e9] bg-[#0ea5e9]/12 text-[#0ea5e9] shadow-sm"
                    : "border-[#1a2e4a] text-[#94aec8] hover:border-[#0ea5e9]/40"
                }`}
              >
                {windows[name].label}
              </button>
            ))}
            {result?.hasHeatmap && (
              <button
                type="button"
                aria-pressed={showHeatmap}
                onClick={() => setShowHeatmap(v => !v)}
                className={`ml-auto rounded-xl border px-3.5 py-1.5 font-semibold transition-all ${
                  showHeatmap
                    ? "border-[#f97316]/40 bg-[#f97316]/12 text-[#f97316]"
                    : "border-[#0ea5e9]/35 bg-[#0ea5e9]/10 text-[#0ea5e9] hover:bg-[#0ea5e9]/18"
                }`}
              >
                {showHeatmap ? "Xem ảnh CT gốc" : "Bật AI Heatmap"}
              </button>
            )}
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-xl overflow-hidden rounded-2xl border border-[#1a2e4a] bg-black shadow-[0_18px_40px_-14px_rgba(15,45,58,0.35)]">
            <div ref={element} className="h-full w-full" />
            {!showHeatmap && result?.boxes?.length ? (
              // Same box the image is drawn in, so 0..1 coordinates match the CT.
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={aspect >= 1
                  ? { width: "100%", aspectRatio: String(aspect) }
                  : { height: "100%", aspectRatio: String(aspect) }}
              >
                {result.boxes.map((box, i) => {
                  const left = Math.min(box.x1, box.x2) * 100;
                  const top = Math.min(box.y1, box.y2) * 100;
                  const width = Math.abs(box.x2 - box.x1) * 100;
                  const height = Math.abs(box.y2 - box.y1) * 100;
                  return (
                    <div
                      key={i}
                      className="absolute rounded-sm border-2 border-[#22d3ee] shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                      style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                    >
                      <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 font-mono-data text-[10px] text-[#22d3ee]">
                        {box.label} {(box.score * 100).toFixed(0)}%{box.source === "cam_approx" ? " ~" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}
            {heatmapUrl && <img src={heatmapUrl} alt={`Heatmap scan #${slice.id}`} className="absolute inset-0 h-full w-full bg-black object-contain" />}
          </div>

          <input
            type="range"
            min={0}
            max={slices.length - 1}
            value={index}
            disabled={slices.length < 2}
            onChange={event => setIndex(Number(event.target.value))}
            aria-label="Chọn lát cắt"
            className="w-full accent-[#0b8a7e]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1a2e4a] bg-[#04091a] px-4 py-2.5">
            <span className="font-mono-data text-[#64849e]">Lát {index + 1}/{slices.length} · Scan #{slice.id}</span>
            {!result ? (
              <span className="text-[#64849e]">Chưa có kết quả AI</span>
            ) : (
              <span className={`font-semibold ${result.hasHemorrhage ? "text-[#ef4444]" : "text-[#22c55e]"}`}>
                {result.hasHemorrhage ? `Nghi ngờ xuất huyết: ${result.hemorrhageType ?? "không rõ loại"}` : "Không phát hiện xuất huyết"}
                {` · Xác suất ${(result.confidence * 100).toFixed(1)}%`}
              </span>
            )}
          </div>

          {result && <ProbabilityTable result={result} />}
        </>
      )}
    </section>
  );
}
