import demoSeed from "../data/demoSeed.json";
import productsSeed from "../data/productsSeed.json";

const STORAGE_KEY = "ln_crm_demo_state_v1";

export function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...demoSeed, products: productsSeed };
    }
    const parsed = JSON.parse(raw);
    return {
      prospects: Array.isArray(parsed.prospects) ? parsed.prospects : demoSeed.prospects,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : demoSeed.alerts,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : demoSeed.appointments,
      products:
        Array.isArray(parsed.products) && parsed.products.length
          ? parsed.products
          : productsSeed,
    };
  } catch {
    return { ...demoSeed, products: productsSeed };
  }
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar errores de cuota/privacidad
  }
}

export function resetLocalState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar
  }
  return { ...demoSeed, products: productsSeed };
}

export function exportProductsJson(products, filename = "productsSeed.json") {
  const blob = new Blob([JSON.stringify(products, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function upsertProspect(prospects, updated) {
  const exists = prospects.some((p) => p.id === updated.id);
  return exists
    ? prospects.map((p) => (p.id === updated.id ? updated : p))
    : [updated, ...prospects];
}

export function togglePolicyOnProspect(prospect, policyOrId, mode = "add") {
  if (!prospect) return null;
  const current = prospect.policies || [];
  const nextPolicies =
    mode === "remove"
      ? current.filter((pol) => pol.id !== policyOrId)
      : [...current, policyOrId];
  return {
    ...prospect,
    policies: nextPolicies,
    policiesCount: nextPolicies.length,
  };
}
