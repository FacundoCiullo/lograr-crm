import { useMemo } from "react";

function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

export function CategoryDonut({ categories = [], totalArs = 0 }) {
  const palette = ["#0f2c4c", "#0082c8", "#0d9488", "#d97706", "#64748b"];
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const slices = useMemo(() => {
    const sum = categories.reduce((acc, c) => acc + (c.premiumArs || 0), 0);
    if (sum <= 0) return [];
    let offset = 0;
    return categories.slice(0, 5).map((cat, idx) => {
      const share = (cat.premiumArs || 0) / sum;
      const length = share * circumference;
      const slice = {
        ...cat,
        color: palette[idx % palette.length],
        pct: Math.round(share * 100),
        dasharray: `${length} ${circumference}`,
        dashoffset: -offset,
      };
      offset += length;
      return slice;
    });
  }, [categories, circumference]);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />
          {slices.map((s) => (
            <circle
              key={s.category}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth="16"
              strokeDasharray={s.dasharray}
              strokeDashoffset={s.dashoffset}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold text-slate-400 uppercase">
            Cartera
          </span>
          <span className="crm-tabular text-navy-ink text-xs font-bold">
            {formatArs(totalArs)}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {slices.length === 0 ? (
          <p className="text-text-muted text-xs">
            Sin datos de categorías todavía.
          </p>
        ) : (
          slices.map((s) => (
            <div
              key={s.category}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-navy-ink truncate font-medium">
                  {s.category}
                </span>
              </span>
              <span className="crm-tabular shrink-0 font-semibold text-slate-600">
                {s.pct}% · {formatArs(s.premiumArs)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
