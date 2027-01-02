import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "../ui/CrmIcon";

function formatArs(amount) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString("es-AR", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `$ ${formatted}`;
}

export function PolicyModal({
  open,
  onClose,
  onAddPolicy,
  products = [],
  existingPolicies = [],
  onDeletePolicy,
}) {
  const activeProducts = useMemo(
    () =>
      (Array.isArray(products) ? products : []).filter(
        (p) => p.active !== false
      ),
    [products]
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set(activeProducts.map((p) => p.category).filter(Boolean))
      ),
    [activeProducts]
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const [category, setCategory] = useState("");
  const [plan, setPlan] = useState("");
  const [code, setCode] = useState("");
  const [premiumArs, setPremiumArs] = useState("");
  const [startDate, setStartDate] = useState(todayIso);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");

  const backdropMouseDownRef = useRef(false);
  const lastProductKeyRef = useRef("");

  const plansInCategory = useMemo(
    () => activeProducts.filter((p) => p.category === category),
    [activeProducts, category]
  );

  useEffect(() => {
    if (!open) return;
    const defaultCat = categories[0] || "";
    const firstProd = activeProducts.find((p) => p.category === defaultCat);
    const initialAmount = Number(firstProd?.premiumArs ?? 0) || 0;

    setCategory(defaultCat);
    setPlan(firstProd?.name || "");
    setCode("");
    setPremiumArs(initialAmount > 0 ? String(initialAmount) : "");
    setStartDate(new Date().toISOString().slice(0, 10));
    setExpiresAt("");
    setError("");
    lastProductKeyRef.current = firstProd
      ? `${defaultCat}::${firstProd.name}`
      : "";
  }, [open, categories, activeProducts]);

  useEffect(() => {
    if (!open || !plansInCategory.length) {
      if (open) setPlan("");
      return;
    }
    const currentInCat = plansInCategory.find((p) => p.name === plan);
    const chosen = currentInCat || plansInCategory[0];
    if (!currentInCat) {
      setPlan(chosen.name);
    }

    const key = `${category}::${chosen.name}`;
    if (key !== lastProductKeyRef.current) {
      lastProductKeyRef.current = key;
      const refAmount = Number(chosen.premiumArs ?? 0) || 0;
      setPremiumArs(refAmount > 0 ? String(refAmount) : "");
    }
  }, [open, plansInCategory, plan, category]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedProduct = plansInCategory.find((p) => p.name === plan);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!category || !plan.trim()) {
      setError("Cargá al menos un producto activo en Firebase primero.");
      return;
    }
    if (!startDate) {
      setError("Ingresá la fecha de alta.");
      return;
    }
    if (!expiresAt) {
      setError("Ingresá la fecha de vencimiento.");
      return;
    }
    if (expiresAt < startDate) {
      setError("La fecha de vencimiento no puede ser anterior al alta.");
      return;
    }

    const numericAmount =
      Number(String(premiumArs).replace(/[^\d.,]/g, "").replace(",", ".")) ||
      0;

    onAddPolicy?.({
      id: `pol-${Date.now()}`,
      category,
      carrier: category,
      plan: plan.trim(),
      detail: selectedProduct?.detail || "",
      code: code.trim() || `POL-${Math.floor(100 + Math.random() * 900)}`,
      currency: "ARS",
      premiumArs: numericAmount,
      startDate,
      expiresAt,
    });

    onClose?.();
  };

  return (
    <div
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose?.();
        }
        backdropMouseDownRef.current = false;
      }}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-bg-card border-border w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl"
      >
        <div className="bg-navy-header flex items-center justify-between px-6 py-4 text-white">
          <div>
            <h3 className="text-base font-bold text-white">Nueva póliza</h3>
            <p className="text-xs text-sky-200">
              Valores en pesos argentinos (ARS).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <CrmIcon name="close" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 px-6 py-5">
          {categories.length === 0 ? (
            <p className="border-border bg-bg-main text-text-muted rounded-xl border border-dashed p-4 text-center text-xs">
              No hay productos activos en Firebase. Agregá uno en la sección
              Productos.
            </p>
          ) : (
            <>
              <div>
                <label
                  htmlFor="policy-category"
                  className="crm-label-micro mb-1 block"
                >
                  Categoría / Compañía
                </label>
                <select
                  id="policy-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="crm-input w-full"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="policy-plan"
                  className="crm-label-micro mb-1 block"
                >
                  Plan / Producto
                </label>
                <select
                  id="policy-plan"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                  className="crm-input w-full"
                >
                  {plansInCategory.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="policy-code" className="crm-label-micro mb-1 block">
              Número de póliza o cuenta
            </label>
            <input
              id="policy-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej. POL-48291"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label
              htmlFor="policy-premium"
              className="crm-label-micro mb-1 block"
            >
              Prima / aporte (ARS)
            </label>
            <input
              id="policy-premium"
              value={premiumArs}
              onChange={(e) => setPremiumArs(e.target.value)}
              placeholder="Ej. 185000"
              className="crm-input crm-tabular w-full font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="policy-start-date"
                className="crm-label-micro mb-1 block"
              >
                Fecha de alta
              </label>
              <input
                id="policy-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="crm-input crm-tabular w-full"
              />
            </div>
            <div>
              <label
                htmlFor="policy-expires-at"
                className="crm-label-micro mb-1 block"
              >
                Fecha de vencimiento
              </label>
              <input
                id="policy-expires-at"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="crm-input crm-tabular w-full"
              />
            </div>
          </div>

          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-4 py-2 text-sm font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={categories.length === 0}
              className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Agregar póliza
            </button>
          </div>

          {existingPolicies.length > 0 && (
            <div className="border-border space-y-2 border-t pt-3">
              <p className="crm-label-micro">
                Pólizas cargadas ({existingPolicies.length})
              </p>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {existingPolicies.map((pol) => (
                  <div
                    key={pol.id}
                    className="border-border bg-bg-main flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-navy-ink truncate font-bold">
                        {pol.plan || pol.carrier}{" "}
                        <span className="text-accent font-semibold">
                          ({pol.code})
                        </span>
                      </p>
                      <p className="crm-tabular text-text-muted text-xs">
                        {formatArs(pol.premiumArs ?? 0)} • Alta{" "}
                        {pol.startDate || "—"} • Vence {pol.expiresAt}
                      </p>
                    </div>
                    {onDeletePolicy && (
                      <button
                        type="button"
                        onClick={() => onDeletePolicy(pol.id)}
                        className="shrink-0 cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
