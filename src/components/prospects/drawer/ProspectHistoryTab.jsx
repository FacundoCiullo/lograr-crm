import { formatDateTime } from "./prospectDrawerHelpers";

export function ProspectHistoryTab({ stageHistory }) {
  return (
    <div className="crm-surface space-y-3 rounded-2xl border p-4">
      <h3 className="crm-label-micro text-navy-ink">
        Movimientos y eventos del expediente
      </h3>
      {stageHistory.length === 0 ? (
        <p className="text-text-muted text-xs">Sin movimientos registrados.</p>
      ) : (
        <ul className="space-y-2 text-xs">
          {stageHistory.map((ev, i) => (
            <li
              key={ev.id || i}
              className="border-border bg-bg-main rounded-xl border px-3.5 py-2.5"
            >
              <p className="text-navy-ink font-semibold">
                {ev.from ? `${ev.from} → ${ev.to}` : ev.to}
              </p>
              <p className="text-text-muted mt-0.5 text-[11px]">
                {formatDateTime(ev.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
