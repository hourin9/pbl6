import { useCallback, useEffect, useRef, useState } from "react";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { acknowledgeAlert, alertHubUrl, getAlerts, type CaseAlert } from "../services/api";

interface Props {
  onNewAlert: () => void;
  onOpen: (caseId: number) => void;
}

// The backend stores UTC but sends no time zone suffix.
const formatTime = (value: string) =>
  new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`).toLocaleString("vi-VN");

export default function AlertPanel({ onNewAlert, onOpen }: Props) {
  const [alerts, setAlerts] = useState<CaseAlert[]>([]);
  const [error, setError] = useState("");
  const onNewAlertRef = useRef(onNewAlert);
  onNewAlertRef.current = onNewAlert;

  const load = useCallback(async () => {
    try {
      setAlerts(await getAlerts());
      setError("");
    } catch {
      setError("Không tải được cảnh báo");
    }
  }, []);

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl(alertHubUrl)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("NewAlert", () => {
      void load();
      onNewAlertRef.current();
    });
    // Catch up on anything sent while disconnected.
    connection.onreconnected(() => void load());

    const started = connection.start()
      .then(load)
      .catch(() => {
        setError("Mất kết nối thời gian thực");
        void load();
      });

    return () => {
      void started.finally(() => connection.stop());
    };
  }, [load]);

  async function acknowledge(id: number) {
    try {
      await acknowledgeAlert(id);
      setAlerts(list => list.filter(a => a.id !== id));
    } catch {
      setError("Không xác nhận được cảnh báo");
    }
  }

  if (alerts.length === 0 && !error) return null;

  return (
    <aside
      aria-live="assertive"
      className="fixed bottom-20 right-5 z-[90] max-h-[60vh] w-80 space-y-2.5 overflow-y-auto rounded-2xl border border-[#ef4444]/35 bg-[#0b1229] p-4 text-xs shadow-[0_20px_48px_-14px_rgba(239,68,68,0.28)] backdrop-blur-xl"
    >
      {error && <p className="text-[#f97316]">{error}</p>}
      {alerts.length > 0 && (
        <div className="flex items-center gap-2 font-semibold text-[#ef4444]">
          <span className="h-2 w-2 rounded-full bg-[#ef4444] animate-ping" />
          <span>Cảnh báo khẩn cấp ({alerts.length})</span>
        </div>
      )}
      {alerts.map(alert => (
        <div key={alert.id} className="rounded-xl border border-[#1a2e4a] bg-[#04091a]/60 p-3 transition-all hover:border-[#ef4444]/40">
          <div className="font-mono-data text-[11px] text-[#94aec8]">Ca #{alert.caseId} · {formatTime(alert.sentAt)}</div>
          <div className="mt-2 flex gap-3 font-semibold">
            <button type="button" onClick={() => onOpen(alert.caseId)} className="rounded-lg bg-[#0ea5e9]/15 px-2.5 py-1 text-[#0ea5e9] hover:bg-[#0ea5e9]/25">Xem ca</button>
            <button type="button" onClick={() => void acknowledge(alert.id)} className="rounded-lg bg-[#22c55e]/15 px-2.5 py-1 text-[#22c55e] hover:bg-[#22c55e]/25">Đã nhận</button>
          </div>
        </div>
      ))}
    </aside>
  );
}
