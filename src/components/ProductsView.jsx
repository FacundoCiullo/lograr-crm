import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "./ui/CrmIcon";

// ============================================================================
// 1. HELPERS DE FORMATO Y COMISIÓN
// ============================================================================
function getProductPremiumArs(item) {
  const raw = item?.premiumArs ?? item?.premiumUsd ?? 0;
  return Number(raw) || 0;
}

function getProductCommissionPct(item) {
  if (typeof item?.commissionPct === "number") return item.commissionPct;
  if (typeof item?.commissionRate === "number") return item.commissionRate * 100;
  return 15;
}

function formatArs(value) {
  const num = Number(value) || 0;
  if (num <= 0) return "Sin definir";
  return `$ ${num.toLocaleString("es-AR", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

// ============================================================================
// 2. COMPONENTE PRINCIPAL DE PRODUCTOS Y CONVENIOS
// ============================================================================
export function ProductsView({
  products = [],
  categories = [],
  onChangeProducts,
}) {
  const safeProducts = Array.isArray(products) ? products : [];

  const availableCategories = useMemo(() => {
    const fromProps = Array.isArray(categories) ? categories : [];
    const fromProducts = safeProducts.map((p) => p?.category).filter(Boolean);
    return Array.from(new Set([...fromProps, ...fromProducts]));
  }, [categories, safeProducts]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [premiumArs, setPremiumArs] = useState("");
  const [commissionPct, setCommissionPct] = useState("15");
  const [active, setActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const backdropMouseDownRef = useRef(false);

  const activeCategory = category || availableCategories[0] || "";

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const cat of availableCategories) {
      map.set(cat, []);
    }
    for (const item of safeProducts) {
      const cat = String(item?.category || "").trim();
      if (!cat) continue;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries())
      .map(([cat, items]) => ({ category: cat, items }))
      .filter((col) => col.items.length > 0)
      .sort(
        (a, b) =>
          b.items.length - a.items.length ||
          a.category.localeCompare(b.category, "es")
      );
  }, [availableCategories, safeProducts]);

  const visibleColumns = Math.min(Math.max(grouped.length, 1), 5);

  // ==========================================================================
  // 3. HANDLERS DE MODAL Y PERSISTENCIA
  // ==========================================================================
  const openCreateModal = () => {
    setEditingId(null);
    setCategory(availableCategories[0] || "");
    setName("");
    setDetail("");
    setPremiumArs("");
    setCommissionPct("15");
    setActive(true);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    const currentPremium = getProductPremiumArs(item);
    setEditingId(item.id);
    setCategory(item.category || "");
    setName(item.name || "");
    setDetail(item.detail || "");
    setPremiumArs(currentPremium > 0 ? String(currentPremium) : "");
    setCommissionPct(String(getProductCommissionPct(item)));
    setActive(item.active !== false);
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setName("");
    setDetail("");
    setPremiumArs("");
    setCommissionPct("15");
    setCategory("");
    setActive(true);
    setError("");
  };

  const commitProducts = async (nextProducts) => {
    if (!onChangeProducts) {
      setError("No hay conexión activa con Firebase.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onChangeProducts(nextProducts);
    } catch (err) {
      setError(err?.message || "Error al sincronizar con Firebase.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCategory = activeCategory.trim();
    const cleanName = name.trim();
    if (!cleanCategory || !cleanName) return;

    const numericPremium = Math.max(
      0,
      Number(
        String(premiumArs).replace(/[^\d.,]/g, "").replace(",", ".")
      ) || 0
    );
    const numericCommission = Math.min(
      100,
      Math.max(
        0,
        Number(
          String(commissionPct).replace(/[^\d.,]/g, "").replace(",", ".")
        ) || 0
      )
    );

    const nextProducts = editingId
      ? safeProducts.map((item) => {
          if (item.id !== editingId) return item;
          const { premiumUsd: _legacyUsd, ...rest } = item;
          return {
            ...rest,
            category: cleanCategory,
            name: cleanName,
            detail: detail.trim(),
            currency: "ARS",
            premiumArs: numericPremium,
            commissionPct: numericCommission,
            active,
          };
        })
      : [
          ...safeProducts,
          {
            id: `pr-${Date.now()}`,
            category: cleanCategory,
            name: cleanName,
            detail: detail.trim(),
            currency: "ARS",
            premiumArs: numericPremium,
            commissionPct: numericCommission,
            active,
          },
        ];

    await commitProducts(nextProducts);
    closeModal();
  };

  const handleToggleActive = async (id) => {
    const nextProducts = safeProducts.map((item) =>
      item.id === id ? { ...item, active: !item.active } : item
    );
    await commitProducts(nextProducts);
  };

  const handleDelete = async (id) => {
    const nextProducts = safeProducts.filter((item) => item.id !== id);
    await commitProducts(nextProducts);
    if (editingId === id) closeModal();
  };

  // ==========================================================================
  // 4. RENDER: GRILLA POR CATEGORÍA Y MODAL
  // ==========================================================================
  return (
    <section className="mx-auto max-w-[1520px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="crm-label-micro">Catálogo comercial</p>
          <p className="crm-tabular text-text-muted text-xs">
            {safeProducts.length} convenio(s) en Firebase • Valores en ARS
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={openCreateModal}
          className="crm-btn-accent px-4 py-2 text-xs disabled:opacity-60"
        >
          <CrmIcon name="plus" className="h-4 w-4" />
          Nuevo producto
        </button>
      </div>

      {error && !modalOpen && (
        <div className="crm-case-card case-urgent rounded-xl px-4 py-3 text-xs font-semibold">
          {error}
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="crm-surface text-text-muted rounded-2xl border p-8 text-center text-sm">
          Sin productos en Firebase para esta cuenta. Tocá{" "}
          <strong>+ Nuevo producto</strong> para crear el primero.
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <div
            style={{
              gridTemplateColumns: `repeat(${visibleColumns}, minmax(0, 1fr))`,
            }}
            className="grid min-w-[780px] grid-flow-col items-start gap-4 lg:min-w-0"
          >
            {grouped.map((col) => (
              <div
                key={col.category}
                className="crm-surface min-w-0 space-y-3 rounded-2xl border p-3.5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="truncate">{col.category}</h3>
                  <span className="crm-tabular crm-case-card case-normal shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold">
                    {col.items.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {col.items.map((item) => {
                    const premium = getProductPremiumArs(item);
                    const commission = getProductCommissionPct(item);
                    return (
                      <div
                        key={item.id}
                        className="crm-surface hover:border-accent/40 rounded-xl border p-3.5 shadow-2xs transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-navy-ink truncate font-bold">
                              {item.name}
                            </p>
                            {item.detail && (
                              <p className="text-text-muted mt-0.5 text-xs font-medium">
                                {item.detail}
                              </p>
                            )}
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.active
                                ? "crm-case-pill case-success"
                                : "crm-case-card case-muted"
                            }`}
                          >
                            {item.active ? "Activo" : "Inactivo"}
                          </span>
                        </div>

                        <div className="border-border/60 mt-3 space-y-1 border-t pt-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-text-muted font-medium">
                              Prima ref. (ARS)
                            </span>
                            <span
                              className={`crm-tabular font-bold ${
                                premium > 0
                                  ? "text-navy-ink"
                                  : "text-text-muted"
                              }`}
                            >
                              {formatArs(premium)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-text-muted font-medium">
                              Comisión est.
                            </span>
                            <span className="crm-tabular font-semibold text-emerald-700">
                              {commission}%
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleToggleActive(item.id)}
                            className="border-border bg-bg-card text-text-main hover:bg-bg-main cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-60"
                          >
                            {item.active ? "Desactivar" : "Activar"}
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(item)}
                            className="text-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/50 px-2.5 py-1 text-xs font-semibold transition hover:bg-sky-100 disabled:opacity-60"
                          >
                            <CrmIcon name="edit" className="h-3 w-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(item.id)}
                            className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                          >
                            Borrar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          onMouseDown={(e) => {
            backdropMouseDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (backdropMouseDownRef.current && e.target === e.currentTarget) {
              closeModal();
            }
            backdropMouseDownRef.current = false;
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex items-center justify-between px-5 py-4 text-white">
              <div>
                <h2 className="text-base font-bold text-white">
                  {editingId ? "Editar producto" : "Nuevo producto"}
                </h2>
                <p className="text-xs text-sky-200">
                  Configurá categoría, prima, comisión y detalle en ARS.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal"
                className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <CrmIcon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label
                  htmlFor="prod-category"
                  className="crm-label-micro mb-1 block"
                >
                  Categoría
                </label>
                <input
                  id="prod-category"
                  list="crm-product-categories"
                  required
                  value={activeCategory}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ej. Seguros de vida / ahorro"
                  className="crm-input bg-bg-main w-full text-sm font-medium"
                />
                <datalist id="crm-product-categories">
                  {availableCategories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="prod-name"
                  className="crm-label-micro mb-1 block"
                >
                  Nombre del producto
                </label>
                <input
                  id="prod-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Zurich Option"
                  className="crm-input bg-bg-main w-full text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prod-premium-ars"
                    className="crm-label-micro mb-1 block"
                  >
                    Prima referencia (ARS)
                  </label>
                  <input
                    id="prod-premium-ars"
                    type="number"
                    min="0"
                    step="0.01"
                    value={premiumArs}
                    onChange={(e) => setPremiumArs(e.target.value)}
                    placeholder="Ej. 185000"
                    className="crm-input crm-tabular bg-bg-main w-full text-sm font-semibold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-commission-pct"
                    className="crm-label-micro mb-1 block"
                  >
                    Comisión estimada (%)
                  </label>
                  <input
                    id="prod-commission-pct"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={commissionPct}
                    onChange={(e) => setCommissionPct(e.target.value)}
                    placeholder="Ej. 15"
                    className="crm-input crm-tabular bg-bg-main w-full text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="border-border bg-bg-main flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                  />
                  <span className="text-navy-ink">Producto activo</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="prod-detail"
                  className="crm-label-micro mb-1 block"
                >
                  Detalle / descripción
                </label>
                <textarea
                  id="prod-detail"
                  rows={3}
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Breve resumen de cobertura o condiciones..."
                  className="crm-input bg-bg-main w-full text-sm"
                />
              </div>

              {error && (
                <div className="crm-case-card case-urgent rounded-xl px-3.5 py-2 text-xs font-semibold">
                  {error}
                </div>
              )}

              <div className="border-border flex items-center justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="border-border bg-bg-main text-text-main cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition hover:bg-slate-100 disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="crm-btn-accent px-4 py-2 text-xs disabled:opacity-60"
                >
                  {saving
                    ? "Guardando..."
                    : editingId
                      ? "Guardar cambios"
                      : "Crear producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
