import { useMemo, useState } from "react";
import { computeDashboardMetrics } from "../../services/dashboardMetrics";
import { Clock } from "../ui/Clock";
import { CrmIcon } from "../ui/CrmIcon";
import { ActionRadarSection } from "./dashboard/ActionRadarSection";
import { CategoryDonut } from "./dashboard/CategoryDonut";
import { GoalProgressSection } from "./dashboard/GoalProgressSection";

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

function formatMonthLabel(monthKey) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ""));
  if (!match) return monthKey || "Mes actual";
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return dt.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

function getNearestExpiryDays(prospect) {
  const policies = Array.isArray(prospect?.policies) ? prospect.policies : [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let minDiff = null;
  for (const pol of policies) {
    const raw = pol?.expiresAt || pol?.renewalDate;
    if (!raw) continue;
    const iso = String(raw).slice(0, 10);
    const parsed = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) continue;
    const diff = Math.round((parsed - today) / 86400000);
    if (minDiff === null || diff < minDiff) minDiff = diff;
  }
  return minDiff;
}

export function DashboardOverview({
  prospects = [],
  products = [],
  appointments = [],
  onSelectProspect,
}) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [subTab, setSubTab] = useState("overview");
  const [profitGoalArs, setProfitGoalArs] = useState(600000);
  const [clientsGoal, setClientsGoal] = useState(25);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        prospects,
        products,
        selectedMonth,
        now: new Date(),
      }),
    [prospects, products, selectedMonth]
  );

  const catalogActiveCount = useMemo(
    () => products.filter((p) => p?.active !== false).length,
    [products]
  );

  const totalCategoryArs = useMemo(
    () =>
      metrics.topCategories.reduce((sum, c) => sum + (c.premiumArs || 0), 0),
    [metrics.topCategories]
  );

  const historyWithDelta = useMemo(() => {
    const rows = Array.isArray(metrics.history) ? metrics.history : [];
    return rows.map((row, idx) => {
      const prev = idx > 0 ? rows[idx - 1] : null;
      const prevProfit = Number(prev?.profitArs || 0);
      const currProfit = Number(row?.profitArs || 0);
      const deltaPct =
        prev && prevProfit > 0
          ? Math.round(((currProfit - prevProfit) / prevProfit) * 100)
          : null;
      return { ...row, deltaPct };
    });
  }, [metrics.history]);

  const maxHistoryProfit = useMemo(
    () =>
      Math.max(
        1,
        ...historyWithDelta.map((h) =>
          Math.max(h.profitArs || 0, h.premiumArs || 0)
        )
      ),
    [historyWithDelta]
  );

  const currentPeriodActivity = useMemo(() => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);

    const todayMeetings = appointments.filter((a) =>
      String(a?.date || a?.startAt || "").startsWith(todayIso)
    ).length;

    const weekTouches = prospects.filter((p) => {
      if (p?.archived) return false;
      const raw = p?.updatedAt || p?.lastContactAt || p?.createdAt;
      if (!raw) return false;
      const dt = new Date(raw);
      return !Number.isNaN(dt.getTime()) && dt >= weekAgo;
    }).length;

    return { todayMeetings, weekTouches };
  }, [appointments, prospects]);

  const radar = useMemo(() => {
    const active = prospects.filter((p) => !p?.archived);
    const expiringItems = [];
    const stalledItems = [];
    const missingDocsItems = [];

    let expiredCount = 0;

    for (const p of active) {
      const diff = getNearestExpiryDays(p);
      if (diff !== null && diff <= 30) {
        if (diff < 0) expiredCount += 1;
        expiringItems.push({
          id: `exp-${p.id}`,
          name: p.name,
          detail: p.company || p.stage || "Cobertura",
          meta: diff < 0 ? `Vencida ${Math.abs(diff)}d` : `Vence ${diff}d`,
          diff,
          prospect: p,
        });
      }

      if (
        p.stage === "Reagendar" ||
        p.priority === "Urgente" ||
        p.stage === "Propuesta presentada"
      ) {
        stalledItems.push({
          id: `stl-${p.id}`,
          name: p.name,
          detail: p.stage || "Seguimiento",
          meta: p.priority || "Media",
          prospect: p,
        });
      }

      const docsCount = Array.isArray(p.documents) ? p.documents.length : 0;
      const policiesCount = Array.isArray(p.policies) ? p.policies.length : 0;
      if (
        p.stage === "Cliente activo" &&
        (docsCount === 0 || policiesCount === 0)
      ) {
        missingDocsItems.push({
          id: `doc-${p.id}`,
          name: p.name,
          detail: `${policiesCount} póliza(s) · ${docsCount} doc(s)`,
          meta: "Revisar",
          prospect: p,
        });
      }
    }

    expiringItems.sort((a, b) => a.diff - b.diff);

    const retentionPct =
      active.length > 0
        ? Math.max(
            0,
            Math.round(((active.length - expiredCount) / active.length) * 100)
          )
        : 100;

    const activeClientsCount = active.filter(
      (p) => p.stage === "Cliente activo"
    ).length;

    return {
      expiringItems,
      stalledItems,
      missingDocsItems,
      retentionPct,
      activeClientsCount,
    };
  }, [prospects]);

  const { kpis } = metrics;
  const pacePct =
    kpis.totalDays > 0
      ? Math.min(100, Math.round((kpis.elapsedDays / kpis.totalDays) * 100))
      : 0;
  const goalPct =
    profitGoalArs > 0
      ? Math.min(100, Math.round(((kpis.monthlyProfitArs || 0) / profitGoalArs) * 100))
      : 0;
  const remainingDays = Math.max(0, (kpis.totalDays || 30) - (kpis.elapsedDays || 0));
  const missingProfitArs = Math.max(0, profitGoalArs - (kpis.monthlyProfitArs || 0));
  const dailyNeededArs = remainingDays > 0 ? Math.round(missingProfitArs / remainingDays) : 0;

  return (
    <section className="mx-auto max-w-7xl space-y-5">
      {/* 1. Pestañas de modo + selector de período (sin duplicar reloj) */}
      <div className="crm-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-3.5">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-bg-main p-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "history", label: "Histórico" },
            { id: "projection", label: "Proyección" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                subTab === t.id
                  ? "bg-bg-card text-navy-ink shadow-2xs"
                  : "text-text-muted hover:text-navy-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-text-muted text-xs font-medium capitalize">
            {formatMonthLabel(selectedMonth)}
          </span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) =>
              setSelectedMonth(e.target.value || getCurrentMonthKey())
            }
            className="crm-input bg-bg-main py-1.5 text-xs font-semibold"
          />
        </div>
      </div>

      {/* 2. Fila superior: 3 KPIs + tarjeta oscura Hora Local (AR) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="crm-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <p className="crm-label-micro">Productos activos / vendidos</p>
            <CrmIcon name="layers" className="text-accent h-4 w-4" />
          </div>
          <p className="crm-tabular text-navy-ink mt-2 text-2xl font-bold">
            {catalogActiveCount}{" "}
            <span className="text-text-muted text-sm font-semibold">
              / {kpis.soldProductsCount} vend.
            </span>
          </p>
          <p className="text-text-muted mt-1 text-xs">
            {kpis.activeProductsCount} pólizas vigentes en cartera
          </p>
        </div>

        <div className="crm-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <p className="crm-label-micro">Ganancia del mes</p>
            <CrmIcon name="trending" className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="crm-tabular mt-2 text-2xl font-bold text-emerald-700">
            {formatArs(kpis.monthlyProfitArs)}
          </p>
          <p className="text-text-muted mt-1 text-xs">
            {kpis.deltaProfitPct === null
              ? "Sin mes previo para comparar"
              : `${kpis.deltaProfitPct >= 0 ? "+" : ""}${kpis.deltaProfitPct}% vs. mes anterior`}
          </p>
        </div>

        <div className="crm-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <p className="crm-label-micro">Producto líder</p>
            <CrmIcon name="briefcase" className="text-navy-ink h-4 w-4" />
          </div>
          <p className="text-navy-ink mt-2 truncate text-lg font-bold">
            {metrics.topProducts[0]?.name || "Sin ventas"}
          </p>
          <p className="text-text-muted mt-1 text-xs">
            {metrics.topProducts[0]
              ? `${metrics.topProducts[0].count} ops · ${formatArs(metrics.topProducts[0].revenueArs)}`
              : "Cargá pólizas para ver ranking"}
          </p>
        </div>

        <div className="bg-navy-header border-border flex flex-col justify-between rounded-2xl border p-5 text-white shadow-sm">
          <Clock variant="card" />
        </div>
      </div>

      {/* 3. Vista Overview: parámetros del mes en curso + categorías + radar */}
      {subTab === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="crm-surface space-y-4 rounded-2xl border p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-navy-ink">
                    Parámetros del mes en curso
                  </h3>
                  <p className="text-text-muted text-xs">
                    Día {kpis.elapsedDays} de {kpis.totalDays} · ritmo{" "}
                    {pacePct}% vs. {goalPct}% de meta
                  </p>
                </div>
                <span
                  className={`crm-case-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    goalPct >= pacePct ? "case-success" : "case-high"
                  }`}
                >
                  {goalPct >= pacePct ? "En ritmo" : "Por debajo del ritmo"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="bg-bg-main border-border rounded-xl border p-3">
                  <p className="crm-label-micro">Proyección mes</p>
                  <p className="crm-tabular text-navy-ink mt-1 text-sm font-bold">
                    {formatArs(kpis.projectedMonthProfitArs)}
                  </p>
                </div>
                <div className="bg-bg-main border-border rounded-xl border p-3">
                  <p className="crm-label-micro">Ritmo diario req.</p>
                  <p className="crm-tabular text-navy-ink mt-1 text-sm font-bold">
                    {formatArs(dailyNeededArs)}
                  </p>
                </div>
                <div className="bg-bg-main border-border rounded-xl border p-3">
                  <p className="crm-label-micro">Reuniones hoy</p>
                  <p className="crm-tabular text-navy-ink mt-1 text-sm font-bold">
                    {currentPeriodActivity.todayMeetings}
                  </p>
                </div>
                <div className="bg-bg-main border-border rounded-xl border p-3">
                  <p className="crm-label-micro">Movimientos 7d</p>
                  <p className="crm-tabular text-navy-ink mt-1 text-sm font-bold">
                    {currentPeriodActivity.weekTouches}
                  </p>
                </div>
              </div>

              <GoalProgressSection
                monthlyProfitArs={kpis.monthlyProfitArs}
                previousMonthProfitArs={kpis.previousMonthProfitArs}
                profitGoalArs={profitGoalArs}
                activeClientsCount={radar.activeClientsCount}
                clientsGoal={clientsGoal}
                retentionPct={radar.retentionPct}
                pacePct={pacePct}
                onChangeProfitGoal={setProfitGoalArs}
                onChangeClientsGoal={setClientsGoal}
              />
            </div>

            <div className="crm-surface flex flex-col justify-between space-y-4 rounded-2xl border p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-navy-ink">Categorías y productos</h3>
                  <p className="text-text-muted text-xs">
                    Distribución por prima para detectar qué sale más
                  </p>
                </div>
                <span className="crm-case-card case-normal rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  {metrics.topCategories.length} categorías
                </span>
              </div>
              <CategoryDonut
                categories={metrics.topCategories}
                totalArs={totalCategoryArs}
              />
            </div>
          </div>

          <ActionRadarSection
            expiringItems={radar.expiringItems}
            stalledItems={radar.stalledItems}
            missingDocsItems={radar.missingDocsItems}
            onSelectProspect={onSelectProspect}
          />
        </>
      )}

      {/* 4. Vista Histórico: comparativo de desempeños mensuales pasados */}
      {subTab === "history" && (
        <div className="crm-surface space-y-4 rounded-2xl border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-navy-ink">
                Comparativo de desempeños mensuales
              </h3>
              <p className="text-text-muted text-xs">
                Ganancia, prima acumulada y variación mes a mes (MoM).
              </p>
            </div>
            <span className="crm-tabular bg-bg-main text-navy-ink rounded-full px-3 py-1 text-xs font-semibold">
              {historyWithDelta.length} períodos
            </span>
          </div>

          {historyWithDelta.length === 0 ? (
            <p className="text-text-muted text-xs">
              Sin historial mensual todavía.
            </p>
          ) : (
            <div className="space-y-3">
              {historyWithDelta.map((row) => {
                const widthPct = Math.max(
                  4,
                  Math.round(((row.profitArs || 0) / maxHistoryProfit) * 100)
                );
                return (
                  <div
                    key={row.month}
                    className="border-border rounded-xl border p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-navy-ink font-bold capitalize">
                        {formatMonthLabel(row.month)}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="crm-tabular text-text-muted">
                          Ganancia: {formatArs(row.profitArs)} · Prima:{" "}
                          {formatArs(row.premiumArs)}
                        </span>
                        {row.deltaPct !== null && (
                          <span
                            className={`crm-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              row.deltaPct >= 0
                                ? "crm-case-card case-success"
                                : "crm-case-card case-urgent"
                            }`}
                          >
                            {row.deltaPct >= 0 ? "+" : ""}
                            {row.deltaPct}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="bg-bg-main h-2.5 w-full overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. Vista Proyección */}
      {subTab === "projection" && (
        <div className="crm-surface space-y-3 rounded-2xl border p-5">
          <h3 className="text-navy-ink">Proyección de crecimiento del mes</h3>
          <p className="text-text-muted text-xs">
            Calculada según el ritmo de los primeros {kpis.elapsedDays} días de{" "}
            {kpis.totalDays} en {formatMonthLabel(selectedMonth)}.
          </p>
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-4">
            <div className="border-border rounded-xl border p-4">
              <p className="crm-label-micro">Acumulado</p>
              <p className="crm-tabular text-navy-ink mt-1 text-xl font-bold">
                {formatArs(kpis.monthlyProfitArs)}
              </p>
            </div>
            <div className="border-border rounded-xl border p-4">
              <p className="crm-label-micro">Mes anterior</p>
              <p className="crm-tabular text-navy-ink mt-1 text-xl font-bold">
                {formatArs(kpis.previousMonthProfitArs)}
              </p>
            </div>
            <div className="border-border rounded-xl border p-4">
              <p className="crm-label-micro">Ritmo diario req.</p>
              <p className="crm-tabular text-navy-ink mt-1 text-xl font-bold">
                {formatArs(dailyNeededArs)}
              </p>
            </div>
            <div className="border-border rounded-xl border p-4">
              <p className="crm-label-micro">Cierre proyectado</p>
              <p className="crm-tabular mt-1 text-xl font-bold text-emerald-700">
                {formatArs(kpis.projectedMonthProfitArs)}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
