import { useMemo, useState } from "react";

const ALL_STAGES = [
  "Contactar prospecto",
  "Primera reunión agendada",
  "Primera reunión realizada",
  "Segunda reunión agendada",
  "Segunda reunión realizada",
  "Propuesta presentada",
  "Propuesta aceptada y en trámite de alta",
  "Cliente activo",
  "No interesado",
  "Reagendar",
];

const KANBAN_COLUMNS = [
  {
    id: "contacto",
    title: "CONTACTO & REUNIONES",
    headerClass: "bg-sky-50/70 text-[#0f2942]",
    stages: [
      "Contactar prospecto",
      "Primera reunión agendada",
      "Primera reunión realizada",
      "Segunda reunión agendada",
      "Segunda reunión realizada",
    ],
  },
  {
    id: "propuesta",
    title: "PROPUESTA",
    headerClass: "bg-slate-50 text-[#0f2942]",
    stages: ["Propuesta presentada"],
  },
  {
    id: "alta",
    title: "ALTA / EN TRÁMITE",
    headerClass: "bg-indigo-50/70 text-indigo-950",
    stages: ["Propuesta aceptada y en trámite de alta"],
  },
  {
    id: "activo",
    title: "CLIENTE ACTIVO",
    headerClass: "bg-emerald-50 text-emerald-900",
    stages: ["Cliente activo"],
  },
  {
    id: "cerrado",
    title: "CERRADO / REAGENDAR",
    headerClass: "bg-slate-50 text-slate-700",
    stages: ["No interesado", "Reagendar"],
  },
];

const PRIORITY_STYLES = {
  Urgente: "bg-red-600 text-white",
  Alta: "bg-[#0f1c2e] text-white",
  Media: "bg-[#0f1c2e] text-white",
  Baja: "bg-slate-200 text-slate-800",
};

const VIEW_TITLES = {
  dashboard: "Panel Principal",
  prospects: "Prospectos & Planes",
  agenda: "Agenda Diaria",
  alerts: "Mensajería / Alertas",
  products: "Productos y Convenios",
  trajectory: "Trayectoria",
  history: "Historial",
};

export function CrmShell({
  currentUser,
  prospects = [],
  alerts = [],
  appointments = [],
  productsCount = 14,
  activeView,
  onChangeView,
  onLogout,
  onOpenNewProspect,
  onSelectProspect,
  onUpdateStage,
  onDeleteProspect,
  onMarkAllAlertsRead,
  onResetDemo,
  renderAgenda,
  renderProducts,
}) {
  const [internalView, setInternalView] = useState("prospects");
  const view = activeView || internalView;
  const setView = (next) => {
    setInternalView(next);
    onChangeView?.(next);
  };

  const [subView, setSubView] = useState("kanban");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("Todas");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const filteredProspects = useMemo(() => {
    return prospects.filter((p) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q);
      const matchesStage = stageFilter === "Todas" || p.stage === stageFilter;
      const matchesPriority =
        priorityFilter === "Todas" || p.priority === priorityFilter;
      return matchesSearch && matchesStage && matchesPriority;
    });
  }, [prospects, search, stageFilter, priorityFilter]);

  const unreadAlerts = alerts.filter((a) => !a.read).length;
  const initials = (currentUser?.name || "LN")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { id: "dashboard", label: "Panel Principal", badge: null },
    { id: "prospects", label: "Prospectos & Planes", badge: prospects.length },
    { id: "agenda", label: "Agenda Diaria", badge: appointments.length },
    { id: "alerts", label: "Mensajería / Alertas", badge: unreadAlerts },
    { id: "products", label: "Productos", badge: productsCount },
    { id: "trajectory", label: "Trayectoria", badge: null },
    { id: "history", label: "Historial", badge: 0 },
  ];

  const handleDragStart = (e, prospectId) => {
    setDraggedId(prospectId);
    e.dataTransfer.setData("text/plain", prospectId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverCol !== colId) setDragOverCol(colId);
  };

  const handleDrop = (e, col) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || draggedId;
    setDragOverCol(null);
    setDraggedId(null);
    if (!id || !onUpdateStage) return;
    const prospect = prospects.find((p) => p.id === id);
    if (!prospect || col.stages.includes(prospect.stage)) return;
    onUpdateStage(id, col.stages[0]);
  };

  const activeClientsCount = prospects.filter((p) => p.stage === "Cliente activo").length;
  const totalUsd = prospects.reduce((acc, p) => acc + (p.amountUsd || 0), 0);
  const policiesCount = prospects.reduce((acc, p) => acc + (p.policiesCount || 0), 0);

  return (
    <div className="flex min-h-screen bg-[#f4f7fb] text-[#0f2942]">
      <aside className="flex w-64 shrink-0 flex-col justify-between bg-[#0f1c2e] text-slate-200">
        <div>
          <div className="flex items-center gap-3 px-5 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0077b6] font-bold text-white">
              LN
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-white">LN CRM</p>
              <p className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                Finanzas & Seguros
              </p>
            </div>
          </div>

          <div className="mx-3 mb-5 rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0077b6] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {currentUser?.name || "Asesora"}
                </p>
                <p className="truncate text-[11px] text-sky-300">
                  Admin • Cartera Aislada
                </p>
              </div>
            </div>
          </div>

          <nav className="space-y-1 px-3">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#0082c8] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge !== null && (
                    <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full cursor-pointer rounded-xl bg-[#1e3a8a] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Restablecer demo
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full cursor-pointer rounded-xl border border-white/15 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[#0f1c2e]">
              {VIEW_TITLES[view] || "LN CRM Finanzas"}
            </h2>
            <p className="text-xs font-medium text-[#0082c8]">
              Doble verificación activa • Cartera privada
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView("alerts")}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              🔔
              {unreadAlerts > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                  {unreadAlerts}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenNewProspect?.()}
              className="cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#006da8]"
            >
              + Agregar Prospecto
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5 overflow-x-auto p-6">
          {view === "dashboard" && (
            <section className="mx-auto max-w-7xl space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-[#0f1c2e] p-5 text-white">
                  <p className="text-xs uppercase text-sky-200">Clientes Activos</p>
                  <h3 className="mt-1.5 text-3xl font-bold">{activeClientsCount}</h3>
                </div>
                <div className="rounded-2xl bg-[#0082c8] p-5 text-white">
                  <p className="text-xs uppercase text-sky-100">Total Prospectos</p>
                  <h3 className="mt-1.5 text-3xl font-bold">{prospects.length}</h3>
                </div>
                <div className="rounded-2xl border-2 border-sky-400 bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-sky-700">Pólizas Cargadas</p>
                  <h3 className="mt-1.5 text-3xl font-bold">{policiesCount}</h3>
                </div>
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
                  <p className="text-xs font-semibold uppercase text-[#0f1c2e]">Potencial USD</p>
                  <h3 className="mt-1.5 text-3xl font-bold">
                    ${totalUsd.toLocaleString("en-US")}
                  </h3>
                </div>
              </div>
            </section>
          )}

          {view === "agenda" &&
            (renderAgenda ? (
              renderAgenda()
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm">
                Agenda sin renderizador conectado.
              </div>
            ))}

          {view === "products" &&
            (renderProducts ? (
              renderProducts()
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm">
                Productos sin renderizador conectado.
              </div>
            ))}

          {view === "prospects" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#0f1c2e]">
                    Prospectos & Planes
                  </h1>
                  <p className="text-sm font-medium text-[#0082c8]">
                    Cartera aislada del asesor con planes por etapa y coberturas.
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setSubView("kanban")}
                    className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                      subView === "kanban" ? "bg-[#0082c8] text-white" : "text-slate-700"
                    }`}
                  >
                    Kanban
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView("table")}
                    className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                      subView === "table" ? "bg-[#0082c8] text-white" : "text-slate-700"
                    }`}
                  >
                    Tabla
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-12">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nombre, empresa o correo..."
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-2.5 text-sm sm:col-span-6"
                />
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2.5 text-sm sm:col-span-3"
                >
                  <option value="Todas">Todas las etapas</option>
                  {ALL_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2.5 text-sm sm:col-span-3"
                >
                  <option value="Todas">Todas las prioridades</option>
                  <option value="Urgente">Prioridad Urgente</option>
                  <option value="Alta">Prioridad Alta</option>
                  <option value="Media">Prioridad Media</option>
                  <option value="Baja">Prioridad Baja</option>
                </select>
              </div>

              {subView === "kanban" ? (
                <div className="grid min-w-[1120px] grid-cols-5 gap-3.5">
                  {KANBAN_COLUMNS.map((col) => {
                    const colItems = filteredProspects.filter((p) =>
                      col.stages.includes(p.stage)
                    );
                    const isOver = dragOverCol === col.id;
                    return (
                      <div
                        key={col.id}
                        onDragOver={(e) => handleDragOver(e, col.id)}
                        onDragLeave={() =>
                          setDragOverCol((prev) => (prev === col.id ? null : prev))
                        }
                        onDrop={(e) => handleDrop(e, col)}
                        className={`flex min-h-[520px] flex-col rounded-2xl border bg-white/80 ${
                          isOver
                            ? "border-2 border-dashed border-[#0082c8] bg-sky-50/70"
                            : "border-slate-200"
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between rounded-t-2xl border-b border-slate-100 px-3.5 py-3 ${col.headerClass}`}
                        >
                          <h3 className="text-[11px] font-bold uppercase">{col.title}</h3>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold">
                            {colItems.length}
                          </span>
                        </div>
                        <div className="flex-1 space-y-3 p-2.5">
                          {colItems.length === 0 ? (
                            <p className="pt-8 text-center text-xs text-slate-400">
                              Sin casos en esta columna
                            </p>
                          ) : (
                            colItems.map((p) => (
                              <div
                                key={p.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, p.id)}
                                onDragEnd={() => {
                                  setDraggedId(null);
                                  setDragOverCol(null);
                                }}
                                onClick={() => onSelectProspect?.(p)}
                                className={`cursor-grab rounded-xl border bg-white p-3.5 shadow-2xs hover:border-[#0082c8] ${
                                  draggedId === p.id ? "opacity-50" : "border-slate-200"
                                }`}
                              >
                                <div className="mb-2 flex items-center justify-between">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      PRIORITY_STYLES[p.priority] || PRIORITY_STYLES.Media
                                    }`}
                                  >
                                    {p.priority}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteProspect?.(p.id);
                                    }}
                                    className="cursor-pointer text-slate-400 hover:text-red-600"
                                  >
                                    🗑
                                  </button>
                                </div>
                                <h4 className="text-sm font-bold text-[#0f1c2e]">{p.name}</h4>
                                <p className="text-[11px] font-medium text-[#0082c8]">
                                  {p.company}
                                </p>
                                <select
                                  value={p.stage}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => onUpdateStage?.(p.id, e.target.value)}
                                  className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px]"
                                >
                                  {ALL_STAGES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-bold">
                                  <span>${(p.amountUsd || 0).toLocaleString("en-US")}</span>
                                  <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] text-[#0082c8]">
                                    {p.policiesCount || 0} pól.
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-sky-50 text-[11px] font-bold uppercase">
                        <th className="px-5 py-3.5">Prospecto</th>
                        <th className="px-4 py-3.5">Etapa</th>
                        <th className="px-4 py-3.5">Prioridad</th>
                        <th className="px-4 py-3.5">Monto USD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProspects.map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => onSelectProspect?.(p)}
                          className="cursor-pointer hover:bg-sky-50/40"
                        >
                          <td className="px-5 py-3 font-semibold">{p.name}</td>
                          <td className="px-4 py-3">{p.stage}</td>
                          <td className="px-4 py-3">{p.priority}</td>
                          <td className="px-4 py-3 font-bold">
                            ${(p.amountUsd || 0).toLocaleString("en-US")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {view === "alerts" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Mensajería / Alertas</h1>
                <button
                  type="button"
                  onClick={onMarkAllAlertsRead}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
                >
                  Marcar todo como leído
                </button>
              </div>
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-sm"
                >
                  <p className="font-bold">{a.title}</p>
                  <p className="text-xs text-slate-600">{a.detail}</p>
                </div>
              ))}
            </div>
          )}

          {view !== "dashboard" &&
            view !== "prospects" &&
            view !== "agenda" &&
            view !== "alerts" &&
            view !== "products" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
                Vista <strong>{view}</strong> lista para conectar.
              </div>
            )}
        </main>
      </div>
    </div>
  );
}
