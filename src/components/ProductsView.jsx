import { useMemo, useState } from "react";

const CATEGORIES = [
  "Seguros de vida / ahorro",
  "Inversión / Custodia",
  "Salud / Protección",
];

const DEFAULT_PRODUCTS = [
  // Seguros de Vida / Ahorro
  { id: "pr-1", category: "Seguros de vida / ahorro", name: "Zurich Option", detail: "Vida y ahorro flexible", active: true },
  { id: "pr-2", category: "Seguros de vida / ahorro", name: "Zurich Invest", detail: "Capitalización con inversión", active: true },
  { id: "pr-3", category: "Seguros de vida / ahorro", name: "Zurich Advanced", detail: "Protección integral", active: true },
  { id: "pr-4", category: "Seguros de vida / ahorro", name: "Zurich Easy life", detail: "Vida simple", active: true },
  { id: "pr-5", category: "Seguros de vida / ahorro", name: "Zurich University", detail: "Proyecto educativo", active: true },
  { id: "pr-6", category: "Seguros de vida / ahorro", name: "Zurich Impact", detail: "Impacto sostenible", active: true },
  // Inversión / Custodia
  { id: "pr-7", category: "Inversión / Custodia", name: "Pershing", detail: "Custodia internacional", active: true },
  { id: "pr-8", category: "Inversión / Custodia", name: "ITA Evo", detail: "Cartera evolutiva", active: true },
  { id: "pr-9", category: "Inversión / Custodia", name: "ITA Platinum", detail: "Banca privada", active: true },
  { id: "pr-10", category: "Inversión / Custodia", name: "ITA Access", detail: "Acceso global", active: true },
  { id: "pr-11", category: "Inversión / Custodia", name: "Balanz", detail: "Mercado local y exterior", active: true },
  { id: "pr-12", category: "Inversión / Custodia", name: "Inviu", detail: "Inversión digital", active: true },
  // Salud / Protección
  { id: "pr-13", category: "Salud / Protección", name: "BMI", detail: "Salud internacional", active: true },
  { id: "pr-14", category: "Salud / Protección", name: "American Fidelity", detail: "Protección complementaria", active: true },
];

export function ProductsView({ products: externalProducts, onChangeProducts }) {
  const [internalProducts, setInternalProducts] = useState(DEFAULT_PRODUCTS);
  const products = externalProducts ?? internalProducts;

  const setProducts = (updater) => {
    if (onChangeProducts) {
      onChangeProducts(typeof updater === "function" ? updater(products) : updater);
    } else {
      setInternalProducts(updater);
    }
  };

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [editingId, setEditingId] = useState(null);

  const grouped = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      category: cat,
      title:
        cat === "Seguros de vida / ahorro"
          ? "Seguros de Vida / Ahorro"
          : cat,
      items: products.filter(
        (p) => p.category.toLowerCase() === cat.toLowerCase()
      ),
    }));
  }, [products]);

  const handleClear = () => {
    setEditingId(null);
    setName("");
    setDetail("");
    setCategory(CATEGORIES[0]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                category,
                name: name.trim(),
                detail: detail.trim() || "Cobertura base",
              }
            : item
        )
      );
    } else {
      setProducts((prev) => [
        ...prev,
        {
          id: `pr-${Date.now()}`,
          category,
          name: name.trim(),
          detail: detail.trim() || "Cobertura base",
          active: true,
        },
      ]);
    }
    handleClear();
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setCategory(item.category);
    setName(item.name);
    setDetail(item.detail);
  };

  const handleToggleActive = (id) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      )
    );
  };

  const handleDelete = (id) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) handleClear();
  };

  return (
    <section className="mx-auto max-w-[1520px] space-y-5">
      {/* Barra de alta / edición */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:grid-cols-12"
      >
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f1c2e] lg:col-span-3"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del producto o aseguradora"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e] lg:col-span-3"
        />

        <input
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="Detalle / cobertura base"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e] lg:col-span-4"
        />

        <div className="flex items-center gap-2 lg:col-span-2">
          <button
            type="submit"
            className="flex-1 cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#006da8]"
          >
            {editingId ? "Actualizar" : "Guardar"}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Limpiar
          </button>
        </div>
      </form>

      {/* Columnas por categoría */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {grouped.map((col) => (
          <div
            key={col.category}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[#0f1c2e]">{col.title}</h3>
              <span className="text-xs font-bold text-[#0082c8]">
                {col.items.length}
              </span>
            </div>

            <div className="space-y-3">
              {col.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0f1c2e]">
                        {item.name}
                      </p>
                      <p className="text-xs font-medium text-[#0082c8]">
                        {item.detail}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.active
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border border-slate-200 bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.active ? "Activo" : "Cancelado"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item.id)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {item.active ? "Cancelar" : "Activar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="cursor-pointer rounded-lg border border-sky-200 bg-sky-50/50 px-3 py-1 text-xs font-semibold text-[#0082c8] hover:bg-sky-100"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Borrar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
