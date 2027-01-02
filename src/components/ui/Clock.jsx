import { useEffect, useState } from "react";

export function Clock({
  variant = "card", // "card" (igual a Agenda) | "pill" (compacto)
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
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  if (variant === "pill") {
    return (
      <div
        aria-label={label}
        className={`border-border bg-bg-main inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${className}`}
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span className="text-text-muted font-semibold">AR</span>
        <span className="crm-tabular text-navy-ink font-bold">{timeLabel}</span>
        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
          EN VIVO
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label={label}
      className={`bg-navy-header rounded-2xl px-5 py-4 text-white shadow-sm ${className}`}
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
