import { CrmIcon } from "../../ui/CrmIcon";

export function ProspectPlanTab({
  planTitle,
  objective,
  steps,
  newStep,
  completedSteps,
  progressPct,
  onChangePlanTitle,
  onChangeObjective,
  onChangeNewStep,
  onAddStep,
  onToggleStep,
  onDeleteStep,
}) {
  return (
    <div className="crm-surface space-y-4 rounded-2xl border p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="plan-title" className="crm-label-micro mb-1 block">
            Título del plan
          </label>
          <input
            id="plan-title"
            type="text"
            value={planTitle}
            onChange={(e) => onChangePlanTitle(e.target.value)}
            className="crm-input bg-bg-main w-full text-xs"
          />
        </div>
        <div>
          <label htmlFor="plan-obj" className="crm-label-micro mb-1 block">
            Objetivo
          </label>
          <input
            id="plan-obj"
            type="text"
            value={objective}
            onChange={(e) => onChangeObjective(e.target.value)}
            className="crm-input bg-bg-main w-full text-xs"
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="crm-label-micro">Progreso del plan</span>
          <span className="crm-tabular text-navy-ink font-bold">
            {completedSteps}/{steps.length} ({progressPct}%)
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="bg-accent h-full transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <form onSubmit={onAddStep} className="flex gap-2">
        <input
          type="text"
          value={newStep}
          onChange={(e) => onChangeNewStep(e.target.value)}
          placeholder="Agregar paso al plan..."
          className="crm-input bg-bg-main flex-1 text-xs"
        />
        <button
          type="submit"
          className="crm-btn-accent shrink-0 px-3 py-1.5 text-xs"
        >
          Agregar
        </button>
      </form>

      <ul className="divide-border divide-y rounded-xl border">
        {steps.length === 0 ? (
          <li className="text-text-muted px-4 py-4 text-center text-xs">
            Sin pasos cargados.
          </li>
        ) : (
          steps.map((st) => (
            <li
              key={st.id}
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
            >
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(st.done)}
                  onChange={() => onToggleStep(st.id)}
                  className="rounded"
                />
                <span
                  className={
                    st.done ? "text-text-muted line-through" : "text-navy-ink"
                  }
                >
                  {st.text}
                </span>
              </label>
              <button
                type="button"
                onClick={() => onDeleteStep(st.id)}
                className="text-text-muted cursor-pointer hover:text-red-600"
                aria-label="Quitar paso"
              >
                <CrmIcon name="trash" className="h-3.5 w-3.5" />
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
