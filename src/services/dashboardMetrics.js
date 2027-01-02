// ============================================================================
// 1. CONSTANTES Y CONFIGURACIÓN DE PERÍODOS
// ============================================================================
const DEFAULT_COMMISSION_RATE = 0.15; // Fallback si el producto/póliza no trae comisión
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toMonthKey(dateInput) {
  if (!dateInput) return null;
  if (typeof dateInput?.toDate === "function") {
    const d = dateInput.toDate();
    if (Number.isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  const raw = String(dateInput).trim();
  const match = /^(\d{4})-(\d{2})/.exec(raw);
  return match ? `${match[1]}-${match[2]}` : null;
}

function getPreviousMonthKey(monthKey) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const prev = new Date(year, month - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

function getMonthProgress(monthKey, now = new Date()) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ""));
  if (!match) return { elapsedDays: 1, totalDays: 30 };
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();

  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (monthKey < currentKey) return { elapsedDays: totalDays, totalDays };
  if (monthKey > currentKey) return { elapsedDays: 0, totalDays };
  return { elapsedDays: Math.max(1, now.getDate()), totalDays };
}

// ============================================================================
// 2. NORMALIZACIÓN DE PÓLIZAS, PRODUCTOS Y GANANCIA
// ============================================================================
function buildProductLookup(products = []) {
  const byId = new Map();
  const byName = new Map();
  for (const prod of products) {
    if (!prod) continue;
    if (prod.id) byId.set(String(prod.id), prod);
    if (prod.name) byName.set(String(prod.name).trim().toLowerCase(), prod);
  }
  return { byId, byName };
}

function resolvePolicyProfitArs(policy, matchedProduct) {
  if (typeof policy?.commissionArs === "number") return policy.commissionArs;
  if (typeof policy?.profitArs === "number") return policy.profitArs;

  const premium = Number(policy?.premiumArs ?? 0) || 0;
  const rate =
    typeof policy?.commissionRate === "number"
      ? policy.commissionRate
      : typeof matchedProduct?.commissionRate === "number"
        ? matchedProduct.commissionRate
        : typeof matchedProduct?.commissionPct === "number"
          ? matchedProduct.commissionPct / 100
          : DEFAULT_COMMISSION_RATE;

  return Math.round(premium * rate);
}

// ============================================================================
// 3. MÉTRICAS DE PRODUCTOS, CATEGORÍAS Y TOP CLIENTES
// ============================================================================
export function computeDashboardMetrics({
  prospects = [],
  products = [],
  selectedMonth,
  now = new Date(),
}) {
  const activeMonth =
    selectedMonth ||
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const previousMonth = getPreviousMonthKey(activeMonth);

  const { byId, byName } = buildProductLookup(products);
  const activeProspects = prospects.filter((p) => !p.archived);

  let activeProductsCount = 0;
  let soldProductsCount = 0;
  let monthlyProfitArs = 0;
  let previousMonthProfitArs = 0;

  const categoryStats = new Map();
  const productSalesStats = new Map();
  const monthlySeries = new Map();
  const clientRanking = [];

  for (const prospect of activeProspects) {
    const policies = Array.isArray(prospect.policies) ? prospect.policies : [];
    let clientPremium = 0;
    let clientProfit = 0;

    for (const pol of policies) {
      const matched =
        (pol?.productId && byId.get(String(pol.productId))) ||
        (pol?.name && byName.get(String(pol.name).trim().toLowerCase())) ||
        null;

      const category =
        pol?.category || matched?.category || matched?.branch || "General";
      const productLabel =
        matched?.name || pol?.productName || pol?.name || "Póliza / Plan";
      const premium = Number(pol?.premiumArs ?? 0) || 0;
      const profit = resolvePolicyProfitArs(pol, matched);
      const status = String(pol?.status || "active").toLowerCase();
      const monthKey =
        toMonthKey(pol?.soldAt || pol?.closedAt || pol?.createdAt) ||
        activeMonth;

      const isSold =
        status === "sold" ||
        status === "issued" ||
        prospect.stage === "Cliente activo";
      if (isSold) soldProductsCount += 1;
      if (status !== "cancelled" && status !== "expired") {
        activeProductsCount += 1;
      }

      clientPremium += premium;
      clientProfit += profit;

      if (monthKey === activeMonth) monthlyProfitArs += profit;
      if (previousMonth && monthKey === previousMonth) {
        previousMonthProfitArs += profit;
      }

      // Acumulado mensual para historial y comparación
      const serieRow = monthlySeries.get(monthKey) || {
        month: monthKey,
        premiumArs: 0,
        profitArs: 0,
        policiesCount: 0,
      };
      serieRow.premiumArs += premium;
      serieRow.profitArs += profit;
      serieRow.policiesCount += 1;
      monthlySeries.set(monthKey, serieRow);

      // Categorías para gráfico de dona / desglose
      const catRow = categoryStats.get(category) || {
        category,
        count: 0,
        premiumArs: 0,
        profitArs: 0,
      };
      catRow.count += 1;
      catRow.premiumArs += premium;
      catRow.profitArs += profit;
      categoryStats.set(category, catRow);

      // Productos más vendidos
      const prodRow = productSalesStats.get(productLabel) || {
        name: productLabel,
        category,
        count: 0,
        revenueArs: 0,
      };
      prodRow.count += 1;
      prodRow.revenueArs += premium;
      productSalesStats.set(productLabel, prodRow);
    }

    const fallbackAmount = Number(prospect.amountArs ?? 0) || 0;
    const totalClientValue = clientPremium > 0 ? clientPremium : fallbackAmount;

    clientRanking.push({
      id: prospect.id,
      name: prospect.name || "Sin nombre",
      stage: prospect.stage || "Sin etapa",
      priority: prospect.priority || "Media",
      policiesCount: policies.length,
      premiumArs: totalClientValue,
      profitArs: clientProfit,
    });
  }

  // ==========================================================================
  // 4. HISTORIAL, VARIACIÓN Y PROYECCIÓN DE CRECIMIENTO
  // ==========================================================================
  const history = Array.from(monthlySeries.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  const deltaProfitPct =
    previousMonthProfitArs > 0
      ? Math.round(
          ((monthlyProfitArs - previousMonthProfitArs) /
            previousMonthProfitArs) *
            100
        )
      : null;

  const { elapsedDays, totalDays } = getMonthProgress(activeMonth, now);
  const projectedMonthProfitArs =
    elapsedDays > 0
      ? Math.round((monthlyProfitArs / elapsedDays) * totalDays)
      : monthlyProfitArs;

  const topCategories = Array.from(categoryStats.values()).sort(
    (a, b) => b.premiumArs - a.premiumArs
  );
  const topProducts = Array.from(productSalesStats.values()).sort(
    (a, b) => b.count - a.count || b.revenueArs - a.revenueArs
  );
  const topClients = clientRanking
    .sort((a, b) => b.profitArs - a.profitArs || b.premiumArs - a.premiumArs)
    .slice(0, 6);

  return {
    activeMonth,
    previousMonth,
    kpis: {
      activeProductsCount,
      soldProductsCount,
      monthlyProfitArs,
      previousMonthProfitArs,
      deltaProfitPct,
      projectedMonthProfitArs,
      elapsedDays,
      totalDays,
    },
    topCategories,
    topProducts,
    topClients,
    history,
  };
}
