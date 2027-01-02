function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

export function GoalProgressSection({
  monthlyProfitArs = 0,
  previousMonthProfitArs = 0,
  profitGoalArs = 600000,
  activeClientsCount = 0,
  clientsGoal = 25,
  retentionPct = 100,
  pacePct = 0,
  onChangeProfitGoal,
  onChangeClientsGoal,
}) {
  const deltaProfitArs = monthlyProfitArs - previousMonthProfitArs;
  const profitPct =
    profitGoalArs > 0
      ? Math.min(100, Math.round((monthlyProfitArs / profitGoalArs) * 100))
      : 0;
  const clientsPct =
    clientsGoal > 0
      ? Math.min(100, Math.round((activeClientsCount / clientsGoal) * 100))
      : 0;

  const goals = [
    {
      id: "profit",
      label: "Objetivo ganancia mensual",
      currentLabel: formatArs(monthlyProfitArs),
      targetLabel: formatArs(profitGoalArs),
      pct: profitPct,
      barClass: "bg-emerald-600",
    },
    {
      id: "clients",
      label: "Clientes activos en cartera",
      currentLabel: `${activeClientsCount}`,
      targetLabel: `${clientsGoal}`,
      pct: clientsPct,
      barClass: "bg-accent",
    },
    {
      id: "retention",
      label: "Salud / vigencia sin vencidas",
      currentLabel: `${retentionPct}%`,
      targetLabel: "100%",
      pct: Math.min(100, Math.max(0, retentionPct)),
      barClass: retentionPct >= 85 ? "bg-sky-600" : "bg-amber-500",
    },
  ];

  return (
    <div className="crm-surface space-y-4 rounded-2xl border p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-navy-ink text-sm font-bold">
            Objetivos y ritmo mes a mes
          </h3>
          <p className="text-text-muted text-xs">
            Variación MoM:{" "}
            <strong
              className={`crm-tabular ${
                deltaProfitArs >= 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {deltaProfitArs >= 0 ? "+" : ""}
              {formatArs(deltaProfitArs)}
            </strong>{" "}
            · Ritmo esperado del período: {pacePct}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 font-semibold text-slate-600">
            Meta ARS
            <input
              type="number"
              min="50000"
              step="50000"
              value={profitGoalArs}
              onChange={(e) =>
                onChangeProfitGoal?.(Math.max(0, Number(e.target.value) || 0))
              }
              className="crm-input w-28 py-1 text-xs"
            />
          </label>
          <label className="flex items-center gap-1.5 font-semibold text-slate-600">
            Meta clientes
            <input
              type="number"
              min="1"
              step="1"
              value={clientsGoal}
              onChange={(e) =>
                onChangeClientsGoal?.(Math.max(1, Number(e.target.value) || 1))
              }
              className="crm-input w-20 py-1 text-xs"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {goals.map((g) => (
          <div
            key={g.id}
            className="border-border bg-bg-main/60 space-y-2 rounded-xl border p-3.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-navy-ink font-semibold">{g.label}</span>
              <span className="crm-tabular font-bold text-slate-700">
                {g.pct}%
              </span>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${g.barClass}`}
                style={{ width: `${g.pct}%` }}
              />
              {g.id !== "retention" && (
                <span
                  title={`Ritmo esperado: ${pacePct}%`}
                  className="bg-navy-header/70 absolute top-0 bottom-0 w-0.5"
                  style={{ left: `${Math.min(100, Math.max(0, pacePct))}%` }}
                />
              )}
            </div>

            <div className="crm-tabular text-text-muted flex items-center justify-between text-[11px]">
              <span>Actual: {g.currentLabel}</span>
              <span>Meta: {g.targetLabel}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
