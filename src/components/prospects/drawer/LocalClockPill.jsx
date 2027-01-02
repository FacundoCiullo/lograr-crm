import { useEffect, useState } from "react";

export function LocalClockPill({
  timeZone = "America/Argentina/Buenos_Aires",
  label = "AR",
  showSeconds = true,
  className = "",
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalMs = showSeconds ? 1000 : 15000;
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [showSeconds]);

  const timeLabel = now.toLocaleTimeString("es-AR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
  });

  return (
    <div
      aria-label={`Hora local ${label}`}
      className={`border-border bg-bg-main inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${className}`}
    >
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      <span className="text-text-muted font-semibold">{label}</span>
      <span className="crm-tabular text-navy-ink font-bold">{timeLabel}</span>
      <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
        En vivo
      </span>
    </div>
  );
}
