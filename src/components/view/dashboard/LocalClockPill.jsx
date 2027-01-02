import { useEffect, useState } from "react";

export function LocalClockPill({
  timeZone = "America/Argentina/Buenos_Aires",
  label = "HORA LOCAL (AR)",
  showSeconds = true,
  showDate = true,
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

  const dateLabel = now.toLocaleDateString("es-AR", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  return (
    <div
      aria-label={label}
      className={`bg-navy-header w-full rounded-2xl px-5 py-4 text-white shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          EN VIVO
        </span>
      </div>

      <p className="crm-tabular mt-2 text-2xl leading-tight font-bold tracking-tight text-white">
        {timeLabel}
      </p>

      {showDate && (
        <p className="mt-1 text-xs font-medium text-slate-300">{dateLabel}</p>
      )}
    </div>
  );
}

export const Clock = LocalClockPill;
