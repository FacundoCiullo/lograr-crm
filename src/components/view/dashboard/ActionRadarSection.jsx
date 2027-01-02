import { CrmIcon } from "../../ui/CrmIcon";

function RadarCard({ title, badge, badgeClass, items, emptyText, onSelect }) {
  return (
    <div className="crm-surface flex flex-col rounded-2xl border p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-navy-ink text-xs font-bold uppercase tracking-wider">
          {title}
        </h4>
        <span
          className={`crm-tabular rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass}`}
        >
          {badge}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-text-muted my-auto py-4 text-center text-xs">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.slice(0, 4).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect?.(item.prospect)}
                className="border-border bg-bg-main hover:border-accent/50 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition"
              >
                <div className="min-w-0">
                  <p className="text-navy-ink truncate font-semibold">
                    {item.name}
                  </p>
                  <p className="text-text-muted truncate text-[11px]">
                    {item.detail}
                  </p>
                </div>
                <span className="crm-tabular shrink-0 text-[11px] font-bold text-slate-700">
                  {item.meta}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ActionRadarSection({
  expiringItems = [],
  stalledItems = [],
  missingDocsItems = [],
  onSelectProspect,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CrmIcon name="bell" className="text-accent h-4 w-4" />
          <h3 className="text-navy-ink text-sm font-bold">
            Radar operativo (apagafuegos)
          </h3>
        </div>
        <span className="text-text-muted text-xs">
          Click en un caso para abrir su expediente
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RadarCard
          title="Vencimientos ≤ 30d / vencidas"
          badge={expiringItems.length}
          badgeClass="crm-case-pill case-urgent"
          items={expiringItems}
          emptyText="Sin vencimientos críticos."
          onSelect={onSelectProspect}
        />

        <RadarCard
          title="Reagendar / seguimiento"
          badge={stalledItems.length}
          badgeClass="crm-case-pill case-high"
          items={stalledItems}
          emptyText="Pipeline al día."
          onSelect={onSelectProspect}
        />

        <RadarCard
          title="Activos sin docs / póliza"
          badge={missingDocsItems.length}
          badgeClass="crm-case-pill case-followup"
          items={missingDocsItems}
          emptyText="Toda la documentación cargada."
          onSelect={onSelectProspect}
        />
      </div>
    </div>
  );
}
