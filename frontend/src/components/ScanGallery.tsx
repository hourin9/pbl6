import { useEffect, useState } from "react";
import { getCaseImages, getScanImageUrl } from "../services/api";

interface Scan { id: number; url?: string; error?: string }

// The backend labels every file application/dicom, so look at the first bytes instead.
async function loadScan(id: number, signal: AbortSignal): Promise<Scan> {
  try {
    const res = await fetch(getScanImageUrl(id), { credentials: "include", signal });
    if (!res.ok) return { id, error: `Lỗi tải ảnh (HTTP ${res.status})` };
    const data = await res.arrayBuffer();
    const [a, b, c, d] = new Uint8Array(data);
    const type = a === 0x89 && b === 0x50 && c === 0x4e && d === 0x47 ? "image/png"
      : a === 0xff && b === 0xd8 && c === 0xff ? "image/jpeg"
      : null;
    if (!type) return { id, error: "Chưa hỗ trợ xem file DICOM" };
    return { id, url: URL.createObjectURL(new Blob([data], { type })) };
  } catch {
    return { id, error: "Không tải được ảnh" };
  }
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
      setScans(images.map(image => ({ id: image.id })));

      // One at a time, so a large series does not fire dozens of requests at once.
      for (const image of images) {
        const loaded = await loadScan(image.id, controller.signal);
        if (controller.signal.aborted) {
          if (loaded.url) URL.revokeObjectURL(loaded.url);
          return;
        }
        if (loaded.url) urls.push(loaded.url);
        setScans(list => list && list.map(s => (s.id === loaded.id ? loaded : s)));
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
        {scans?.map(scan => (
          <figure key={scan.id} className="rounded-xl border border-[#1a2e4a] p-3">
            {scan.url
              ? <img src={scan.url} alt={`Scan #${scan.id}`} className="aspect-square w-full object-contain" />
              : <div className="flex aspect-square items-center justify-center text-xs text-[#64849e]">{scan.error ?? "Đang tải…"}</div>}
            <figcaption className="mt-2 font-mono-data text-xs text-[#64849e]">Scan #{scan.id}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
