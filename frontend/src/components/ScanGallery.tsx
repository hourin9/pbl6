import { useEffect, useState } from "react";
import { getCaseImages, getScanImageUrl, type CaseImage } from "../services/api";

interface Scan {
  id: number;
  result: CaseImage["result"];
  url?: string;
  heatmapUrl?: string;
  error?: string;
}

// The backend labels every scan application/dicom, so look at the first bytes instead.
async function loadImage(path: string, signal: AbortSignal): Promise<{ url?: string; error?: string }> {
  try {
    const res = await fetch(path, { credentials: "include", signal });
    if (!res.ok) return { error: `Lỗi tải ảnh (HTTP ${res.status})` };
    const data = await res.arrayBuffer();
    const [a, b, c, d] = new Uint8Array(data);
    const type = a === 0x89 && b === 0x50 && c === 0x4e && d === 0x47 ? "image/png"
      : a === 0xff && b === 0xd8 && c === 0xff ? "image/jpeg"
      : null;
    if (!type) return { error: "Chưa hỗ trợ xem file DICOM" };
    return { url: URL.createObjectURL(new Blob([data], { type })) };
  } catch {
    return { error: "Không tải được ảnh" };
  }
}

function ScanCard({ scan }: { scan: Scan }) {
  const [showHeatmap, setShowHeatmap] = useState(false);
  const src = showHeatmap ? scan.heatmapUrl : scan.url;
  const result = scan.result;

  return (
    <figure className="rounded-xl border border-[#1a2e4a] p-3">
      {src
        ? <img src={src} alt={`Scan #${scan.id}`} className="aspect-square w-full object-contain" />
        : <div className="flex aspect-square items-center justify-center text-xs text-[#64849e]">{scan.error ?? "Đang tải…"}</div>}
      <figcaption className="mt-2 space-y-1 text-xs">
        <div className="font-mono-data text-[#64849e]">Scan #{scan.id}</div>
        {!result ? (
          <div className="text-[#64849e]">Chưa có kết quả AI</div>
        ) : (
          <div className={result.hasHemorrhage ? "text-[#ef4444]" : "text-[#22c55e]"}>
            {result.hasHemorrhage ? `Nghi ngờ xuất huyết: ${result.hemorrhageType ?? "không rõ loại"}` : "Không phát hiện xuất huyết"}
            {` · xác suất ${(result.confidence * 100).toFixed(1)}%`}
          </div>
        )}
        {scan.heatmapUrl && (
          <button type="button" onClick={() => setShowHeatmap(v => !v)} className="font-semibold text-[#0ea5e9] hover:underline">
            {showHeatmap ? "Xem ảnh gốc" : "Xem heatmap"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export default function ScanGallery({ caseId }: { caseId: number }) {
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    setScans(null);
    setError("");

    (async () => {
      const images = await getCaseImages(caseId);
      if (controller.signal.aborted) return;
      setScans(images.map(({ id, result }) => ({ id, result })));

      // One at a time, so a large series does not fire dozens of requests at once.
      for (const { id, result } of images) {
        const original = await loadImage(getScanImageUrl(id), controller.signal);
        const heatmap = result?.hasHeatmap
          ? await loadImage(`${getScanImageUrl(id)}/heatmap`, controller.signal)
          : {};
        const loaded: Scan = { id, result, url: original.url, error: original.error, heatmapUrl: heatmap.url };
        const created = [original.url, heatmap.url].filter((u): u is string => Boolean(u));
        if (controller.signal.aborted) {
          created.forEach(url => URL.revokeObjectURL(url));
          return;
        }
        urls.push(...created);
        setScans(list => list && list.map(s => (s.id === id ? loaded : s)));
      }
    })().catch((e: unknown) => {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Không tải được danh sách ảnh");
    });

    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [caseId]);

  return (
    <section className="space-y-3 rounded-xl border border-[#1a2e4a] bg-[#0b1229] p-6">
      <div className="font-mono-data text-xs text-[#64849e]">DANH SÁCH ẢNH CT{scans ? ` (${scans.length})` : ""}</div>
      {error && <p className="text-xs text-[#ef4444]">{error}</p>}
      {!error && !scans && <p className="text-xs text-[#64849e]">Đang tải…</p>}
      {scans?.length === 0 && <p className="text-xs text-[#64849e]">Ca này chưa có ảnh scan.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {scans?.map(scan => <ScanCard key={scan.id} scan={scan} />)}
      </div>
    </section>
  );
}
