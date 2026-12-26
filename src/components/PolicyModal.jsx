import { useEffect, useMemo, useState } from "react";

const FALLBACK_PRODUCTS = [
  { id: "pr-1", category: "Seguros de vida / ahorro", name: "Zurich Option", detail: "Vida y ahorro flexible", active: true },
  { id: "pr-2", category: "Seguros de vida / ahorro", name: "Zurich Invest", detail: "Capitalización con inversión", active: true },
  { id: "pr-3", category: "Seguros de vida / ahorro", name: "Zurich Advanced", detail: "Protección integral", active: true },
  { id: "pr-4", category: "Seguros de vida / ahorro", name: "Zurich Easy life", detail: "Vida simple", active: true },
  { id: "pr-5", category: "Seguros de vida / ahorro", name: "Zurich University", detail: "Proyecto educativo", active: true },
  { id: "pr-6", category: "Seguros de vida / ahorro", name: "Zurich Impact", detail: "Impacto sostenible", active: true },
  { id: "pr-7", category: "Inversión / Custodia", name: "Pershing", detail: "Custodia internacional", active: true },
  { id: "pr-8", category: "Inversión / Custodia", name: "ITA Evo", detail: "Cartera evolutiva", active: true },
  { id: "pr-9", category: "Inversión / Custodia", name: "ITA Platinum", detail: "Banca privada", active: true },
  { id: "pr-10", category: "Inversión / Custodia", name: "ITA Access", detail: "Acceso global", active: true },
  { id: "pr-11", category: "Inversión / Custodia", name: "Balanz", detail: "Mercado local y exterior", active: true },
  { id: "pr-12", category: "Inversión / Custodia", name: "Inviu", detail: "Inversión digital", active: true },
  { id: "pr-13", category: "Salud / Protección", name: "BMI", detail: "Salud internacional", active: true },
  { id: "pr-14", category: "Salud / Protección", name: "American Fidelity", detail: "Protección complementaria", active: true },
];

export function PolicyModal({
  open,
  onClose,
  onAddPolicy,
  products = FALLBACK_PRODUCTS,
  existingPolicies = [],
  onDeletePolicy,
}) {
  const activeProducts = useMemo(
    () => (products.length ? products : FALLBACK_PRODUCTS).filter((p) => p.active !== false),
    [products]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeProducts.map((p) => p.category)));
    return unique.length ? unique : ["Seguros de vida / ahorro"];
  }, [activeProducts]);

  const [category, setCategory] = useState(categories[0]);
  const [plan, setPlan] = useState("");
  const [code, setCode] = useState("");
  const [premiumUsd, setPremiumUsd] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");

  const plansInCategory = useMemo(
    () => activeProducts.filter((p) => p.category === category),
    [activeProducts, category]
  );

  useEffect(() => {
    if (!open) return;
    const defaultCat = categories[0];
    const firstPlan =
      activeProducts.find((p) => p.category === defaultCat)?.name || "Zurich Option";
    setCategory(defaultCat);
    setPlan(firstPlan);
    setCode("");
    setPremiumUsd("");
    setExpiresAt("");
    setError("");
  }, [open, categories, activeProducts]);

  useEffect(() => {
    if (!plansInCategory.length) return;
    if (!plansInCategory.some((p) => p.name === plan)) {
      setPlan(plansInCategory[0].name);
    }
  }, [plansInCategory, plan]);

  if (!open) return null;

  const selectedProduct = plansInCategory.find((p) => p.name === plan);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!plan.trim()) {
      setError("Seleccioná o ingresá un producto o plan.");
      return;
    }

    const numericPremium = Number(String(premiumUsd).replace(/[^\d.]/g, "")) || 0;
    onAddPolicy?.({
      id: `pol-${Date.now()}`,
      category,
      carrier: category,
      plan: plan.trim(),
      detail: selectedProduct?.detail || "",
      code: code.trim() || `POL-${Math.floor(100 + Math.random() * 900)}`,
      premiumUsd: numericPremium,
      expiresAt: expiresAt || "2027-12-31",
    });

    onClose?.();
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/55 p-4"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0f1c2e] px-6 py-4 text-white">
          <div>
            <h3 className="text-sm font-bold">Nueva póliza y coberturas</h3>
            <p className="text-[11px] text-sky-300">
              Vinculado a Productos y Convenios activos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-2 py-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] space-y-3.5 overflow-y-auto p-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0f1c2e]">
              Categoría / Convenio
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0f1c2e]">
              Producto o aseguradora
            </label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
            >
              {plansInCategory.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} — {p.detail}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0f1c2e]">
              Número de póliza o cuenta
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej: BMI-209 o ZUR-8841"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f1c2e]">
                Prima / aporte (USD)
              </label>
              <input
                value={premiumUsd}
                onChange={(e) => setPremiumUsd(e.target.value)}
                placeholder="Ej: 310"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f1c2e]">
                Vencimiento
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Agregar póliza
            </button>
          </div>

          {existingPolicies.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Pólizas cargadas ({existingPolicies.length})
              </p>
              {existingPolicies.map((pol) => (
                <div
                  key={pol.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
                >
                  <div>
                    <strong className="text-[#0f1c2e]">{pol.plan || pol.carrier}</strong>{" "}
                    <span className="text-[#0082c8]">({pol.code})</span>
                    <p className="text-[11px] text-slate-500">
                      Prima: USD {(pol.premiumUsd || 0).toLocaleString("en-US")} • Vence{" "}
                      {pol.expiresAt}
                    </p>
                  </div>
                  {onDeletePolicy && (
                    <button
                      type="button"
                      onClick={() => onDeletePolicy(pol.id)}
                      className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
