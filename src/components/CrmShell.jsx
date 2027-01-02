import { useMemo, useState } from "react";
import { CrmIcon } from "./CrmIcon";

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
    headerClass: "kanban-col-contacto",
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
    headerClass: "kanban-col-propuesta",
    stages: ["Propuesta presentada"],
  },
  {
    id: "alta",
    title: "ALTA / EN TRÁMITE",
    headerClass: "kanban-col-alta",
    stages: ["Propuesta aceptada y en trámite de alta"],
  },
  {
    id: "activo",
    title: "CLIENTE ACTIVO",
    headerClass: "kanban-col-activo",
    stages: ["Cliente activo"],
  },
  {
    id: "cerrado",
    title: "CERRADO / REAGENDAR",
    headerClass: "kanban-col-cerrado",
    stages: ["No interesado", "Reagendar"],
  },
];

const PRIORITY_STYLES = {
  Urgente: "crm-case-pill case-urgent",
  Alta: "bg-navy-header text-white",
  Media: "crm-case-card case-normal",
  Baja: "crm-case-card case-muted",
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

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CL";
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getPolicyAmountArs(pol) {
  return Number(pol?.premiumArs ?? 0) || 0;
}

function getProspectAmountArs(prospect) {
  const policies = Array.isArray(prospect?.policies) ? prospect.policies : [];
  if (policies.length > 0) {
    return policies.reduce((sum, pol) => sum + getPolicyAmountArs(pol), 0);
  }
  return Number(prospect?.amountArs ?? 0) || 0;
}

function getNearestExpirationMeta(prospect) {
  const policies = Array.isArray(prospect?.policies) ? prospect.policies : [];
  const dates = policies
    .map((pol) => pol?.expiresAt || pol?.renewalDate)
    .filter(Boolean)
    .map((raw) => {
      const iso = String(raw).slice(0, 10);
      const parsed = new Date(`${iso}T00:00:00`);
      return Number.isNaN(parsed.getTime()) ? null : { iso, parsed };
    })
    .filter(Boolean)
    .sort((a, b) => a.parsed - b.parsed);

  if (!dates.length) {
    return {
      status: "none",
      diffDays: null,
      label: "Sin vencimiento",
      caseClass: "case-muted",
    };
  }

  const nearest = dates[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((nearest.parsed - today) / 86400000);
  const [y, m, d] = nearest.iso.split("-");
  const formatted = y && m && d ? `${d}/${m}/${y}` : nearest.iso;

  if (diffDays < 0) {
    return {
      status: "expired",
      diffDays,
      label: `Vencida (${formatted})`,
      caseClass: "case-urgent",
    };
  }
  if (diffDays <= 30) {
    return {
      status: "soon",
      diffDays,
      label: `Vence en ${diffDays}d (${formatted})`,
      caseClass: "case-high",
    };
  }
  return {
    status: "ok",
    diffDays,
    label: `Vence ${formatted}`,
    caseClass: "case-success",
  };
}

function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

export function CrmShell({
  currentUser,
  prospects = [],
  alerts = [],
  appointments = [],
  productsCount = 0,
  activeView,
  onChangeView,
  onLogout,
  onOpenNewProspect,
  onSelectProspect,
  onUpdateStage,
  onRestoreProspect,
  onDeleteProspect,
  onMarkAllAlertsRead,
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
  const [historySearch, setHistorySearch] = useState("");
  const [stageFilter, setStageFilter] = useState("Todas");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [quickChip, setQuickChip] = useState("all");
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const activeProspects = useMemo(
    () => prospects.filter((p) => !p.archived),
    [prospects]
  );

  const archivedProspects = useMemo(
    () => prospects.filter((p) => Boolean(p.archived)),
    [prospects]
  );

  const prospectsWithMeta = useMemo(
    () =>
      activeProspects.map((p) => ({
        ...p,
        _expiry: getNearestExpirationMeta(p),
        _amountArs: getProspectAmountArs(p),
      })),
    [activeProspects]
  );

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return archivedProspects
      .filter((p) => {
        if (!q) return true;
        return (
          (p.name || "").toLowerCase().includes(q) ||
          (p.company || "").toLowerCase().includes(q) ||
          (p.email || "").toLowerCase().includes(q) ||
          (p.dniCuil || "").toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        ...p,
        _amountArs: getProspectAmountArs(p),
      }));
  }, [archivedProspects, historySearch]);

  const chipCounts = useMemo(() => {
    let soon = 0;
    let expired = 0;
    let activeClients = 0;
    for (const p of prospectsWithMeta) {
      if (p.stage === "Cliente activo") activeClients += 1;
      if (p._expiry.status === "soon") soon += 1;
      if (p._expiry.status === "expired") expired += 1;
    }
    return {
      all: prospectsWithMeta.length,
      soon,
      expired,
      activeClients,
    };
  }, [prospectsWithMeta]);

  const filteredProspects = useMemo(() => {
    return prospectsWithMeta.filter((p) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.dniCuil || "").toLowerCase().includes(q);
      const matchesStage = stageFilter === "Todas" || p.stage === stageFilter;
      const matchesPriority =
        priorityFilter === "Todas" || p.priority === priorityFilter;

      let matchesChip = true;
      if (quickChip === "soon") matchesChip = p._expiry.status === "soon";
      if (quickChip === "expired") matchesChip = p._expiry.status === "expired";
      if (quickChip === "active") matchesChip = p.stage === "Cliente activo";

      return matchesSearch && matchesStage && matchesPriority && matchesChip;
    });
  }, [prospectsWithMeta, search, stageFilter, priorityFilter, quickChip]);

  const unreadAlerts = alerts.filter((a) => !a.read).length;
  const initials = (currentUser?.name || "LN")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { id: "dashboard", label: "Panel Principal", icon: "dashboard", badge: null },
    {
      id: "prospects",
      label: "Prospectos & Planes",
      icon: "users",
      badge: activeProspects.length,
    },
    {
      id: "agenda",
      label: "Agenda Diaria",
      icon: "calendar",
      badge: appointments.length,
    },
    {
      id: "alerts",
      label: "Mensajería / Alertas",
      icon: "bell",
      badge: unreadAlerts,
    },
    {
      id: "products",
      label: "Productos",
      icon: "layers",
      badge: productsCount,
    },
    { id: "trajectory", label: "Trayectoria", icon: "trending", badge: null },
    {
      id: "history",
      label: "Historial",
      icon: "archive",
      badge: archivedProspects.length,
    },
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
    const prospect = activeProspects.find((p) => p.id === id);
    if (!prospect || col.stages.includes(prospect.stage)) return;
    onUpdateStage(id, col.stages[0]);
  };

  const activeClients = prospectsWithMeta.filter(
    (p) => p.stage === "Cliente activo"
  );
  const activeClientsCount = activeClients.length;
  const activePremiumArs = activeClients.reduce(
    (acc, p) => acc + p._amountArs,
    0
  );
  const policiesCount = activeProspects.reduce(
    (acc, p) => acc + (p.policiesCount || p.policies?.length || 0),
    0
  );

  const quickChips = [
    { id: "all", label: "Todos", count: chipCounts.all },
    { id: "soon", label: "Vencen ≤ 30d", count: chipCounts.soon },
    { id: "expired", label: "Vencidas", count: chipCounts.expired },
    { id: "active", label: "Clientes activos", count: chipCounts.activeClients },
  ];

  return (
    <div className="bg-bg-surface text-brand-ink flex min-h-screen">
      <aside className="bg-navy-header flex w-64 shrink-0 flex-col justify-between text-slate-200 shadow-xl">
        <div>
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
            <div className="from-accent to-primary flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white shadow-sm">
              LN
            </div>
            <div>
              <p className="text-base leading-tight font-bold tracking-tight text-white">
                LN CRM
              </p>
              <p className="text-accent-sky text-[11px] font-semibold tracking-wider uppercase">
                Code Fox Lab
              </p>
            </div>
          </div>

          <div className="mx-3 mt-4 mb-5 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center gap-3">
              <div className="bg-navy-pill text-accent-sky flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {currentUser?.name || "Asesora"}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  Cartera aislada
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
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-accent text-white shadow-[0_4px_14px_rgba(0,130,200,0.35)]"
                      : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CrmIcon
                      name={item.icon}
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-white" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== null && (
                    <span
                      className={`crm-tabular ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white/10 text-slate-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <CrmIcon name="logout" className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="crm-surface sticky top-0 z-20 flex items-center justify-between gap-4 border-b px-6 py-3.5 backdrop-blur-xs">
          <div>
            <h2 className="text-navy-ink">
              {VIEW_TITLES[view] || "LN CRM Finanzas"}
            </h2>
            <p className="text-text-muted text-xs">
              Doble verificación activa • Cartera en ARS
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView("alerts")}
              aria-label="Alertas"
              className="border-border bg-bg-card text-text-muted hover:bg-bg-main hover:text-navy-ink relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition"
            >
              <CrmIcon name="bell" className="h-4 w-4" />
              {unreadAlerts > 0 && (
                <span className="crm-tabular bg-priority-urgent absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-xs">
                  {unreadAlerts}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenNewProspect?.()}
              className="crm-btn-accent"
            >
              <CrmIcon name="plus" className="h-4 w-4" />
              Agregar Prospecto
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5 overflow-x-auto p-6">
          {view === "dashboard" && (
            <section className="mx-auto max-w-7xl space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="from-navy-header to-navy-pill rounded-2xl bg-gradient-to-br p-5 text-white shadow-sm">
                  <p className="text-[11px] font-semibold tracking-wider text-sky-200 uppercase">
                    Clientes Activos
                  </p>
                  <h3 className="crm-tabular mt-1.5 text-3xl font-bold text-white">
                    {activeClientsCount}
                  </h3>
                </div>
                <div className="from-accent to-primary rounded-2xl bg-gradient-to-br p-5 text-white shadow-sm">
                  <p className="text-[11px] font-semibold tracking-wider text-sky-100 uppercase">
                    Prima Activa (ARS)
                  </p>
                  <h3 className="crm-tabular mt-1.5 text-3xl font-bold text-white">
                    {formatArs(activePremiumArs)}
                  </h3>
                </div>
                <div className="crm-surface rounded-2xl border p-5">
                  <p className="crm-label-micro text-accent">Pólizas Cargadas</p>
                  <h3 className="crm-tabular text-navy-ink mt-1.5 text-3xl font-bold">
                    {policiesCount}
                  </h3>
                </div>
                <div className="crm-surface crm-case-card case-high rounded-2xl border p-5">
                  <p className="crm-label-micro">Vencen ≤ 30 días</p>
                  <h3 className="crm-tabular mt-1.5 text-3xl font-bold">
                    {chipCounts.soon}
                  </h3>
                </div>
              </div>
            </section>
          )}

          {view === "agenda" &&
            (renderAgenda ? (
              renderAgenda()
            ) : (
              <div className="crm-surface rounded-2xl border p-6 text-sm">
                Agenda sin renderizador conectado.
              </div>
            ))}

          {view === "products" &&
            (renderProducts ? (
              renderProducts()
            ) : (
              <div className="crm-surface rounded-2xl border p-6 text-sm">
                Productos sin renderizador conectado.
              </div>
            ))}

          {view === "alerts" && (
            <section className="mx-auto max-w-5xl space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-navy-ink">Mensajería / Alertas</h1>
                  <p className="text-text-muted text-xs">
                    Avisos de vencimientos, reagendamientos y seguimiento.
                  </p>
                </div>
                {onMarkAllAlertsRead && unreadAlerts > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllAlertsRead}
                    className="border-border bg-bg-card text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold"
                  >
                    Marcar todas como leídas
                  </button>
                )}
              </div>
              {alerts.length === 0 ? (
                <div className="crm-surface rounded-2xl border p-8 text-center text-sm text-text-muted">
                  No hay alertas pendientes.
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const toneClass =
                      alert.severity === "urgent"
                        ? "case-urgent"
                        : alert.severity === "high"
                          ? "case-high"
                          : "case-normal";
                    return (
                      <div
                        key={alert.id}
                        className={`crm-case-card ${toneClass} rounded-2xl p-4 ${
                          alert.read ? "opacity-75" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold">
                            {alert.title || "Aviso de cartera"}
                          </p>
                          <span className="crm-tabular text-[11px] font-semibold opacity-80">
                            {alert.date || ""}
                          </span>
                        </div>
                        <p className="mt-1 text-xs opacity-90">
                          {alert.message || alert.description || ""}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {view === "trajectory" && (
            <section className="mx-auto max-w-5xl space-y-4">
              <div className="crm-surface rounded-2xl border p-6">
                <h1 className="text-navy-ink">Trayectoria</h1>
                <p className="text-text-muted mt-1 text-xs">
                  Resumen de cartera activa ({activeClientsCount} clientes activos •{" "}
                  {formatArs(activePremiumArs)}).
                </p>
              </div>
            </section>
          )}

          {view === "history" && (
            <section className="mx-auto max-w-6xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-navy-ink">Historial</h1>
                  <p className="text-text-muted text-xs">
                    Prospectos archivados con opción de restauración.
                  </p>
                </div>
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Buscar en historial..."
                  className="crm-input w-72"
                />
              </div>
              <div className="crm-surface overflow-x-auto rounded-2xl border">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-border bg-slate-50/90 text-text-muted border-b text-[11px] font-bold tracking-wider uppercase">
                      <th className="px-5 py-3">Prospecto</th>
                      <th className="px-4 py-3">DNI / CUIL</th>
                      <th className="px-4 py-3">Total ARS</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border/60 divide-y">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="text-text-muted px-5 py-8 text-center text-xs"
                        >
                          No hay registros archivados.
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((p) => (
                        <tr key={p.id}>
                          <td className="px-5 py-3 font-semibold text-navy-ink">
                            {p.name}
                          </td>
                          <td className="crm-tabular px-4 py-3 text-xs">
                            {p.dniCuil || "—"}
                          </td>
                          <td className="crm-tabular px-4 py-3 text-xs font-bold">
                            {formatArs(p._amountArs)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {onRestoreProspect && (
                              <button
                                type="button"
                                onClick={() => onRestoreProspect(p.id)}
                                className="border-border text-accent hover:bg-sky-50 cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold"
                              >
                                Restaurar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {view === "prospects" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-navy-ink">Prospectos & Planes</h1>
                  <p className="text-text-muted text-xs">
                    Cartera aislada del asesor con planes por etapa y coberturas.
                  </p>
                </div>
                <div className="crm-surface inline-flex rounded-xl border p-1">
                  <button
                    type="button"
                    onClick={() => setSubView("kanban")}
                    className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      subView === "kanban"
                        ? "bg-navy-header text-white shadow-2xs"
                        : "text-text-main hover:bg-bg-main"
                    }`}
                  >
                    Kanban
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView("table")}
                    className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      subView === "table"
                        ? "bg-navy-header text-white shadow-2xs"
                        : "text-text-main hover:bg-bg-main"
                    }`}
                  >
                    Tabla
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {quickChips.map((chip) => {
                  const isSelected = quickChip === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setQuickChip(chip.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        isSelected
                          ? "border-navy-header bg-navy-header text-white shadow-2xs"
                          : "border-border bg-bg-card text-text-main hover:bg-bg-main"
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span
                        className={`crm-tabular rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {chip.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="crm-surface grid grid-cols-1 gap-3 rounded-2xl border p-3.5 sm:grid-cols-12">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nombre, DNI, empresa o correo..."
                  className="crm-input bg-bg-main sm:col-span-6"
                />
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="crm-input bg-bg-main sm:col-span-3"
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
                  className="crm-input bg-bg-main sm:col-span-3"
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
                          setDragOverCol((prev) =>
                            prev === col.id ? null : prev
                          )
                        }
                        onDrop={(e) => handleDrop(e, col)}
                        className={`bg-bg-card/85 flex min-h-[520px] flex-col rounded-2xl border transition ${
                          isOver
                            ? "border-accent border-2 border-dashed bg-sky-50/70"
                            : "border-border"
                        }`}
                      >
                        <div
                          className={`crm-kanban-head border-border/60 flex items-center justify-between rounded-t-2xl border-b px-3.5 py-3 ${col.headerClass}`}
                        >
                          <h3 className="crm-label-micro">{col.title}</h3>
                          <span className="crm-tabular bg-bg-card text-navy-ink rounded-full px-2 py-0.5 text-[11px] font-bold shadow-2xs">
                            {colItems.length}
                          </span>
                        </div>
                        <div className="flex-1 space-y-3 p-2.5">
                          {colItems.length === 0 ? (
                            <p className="text-text-muted pt-8 text-center text-xs">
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
                                className={`crm-surface hover:border-accent/60 cursor-grab rounded-xl border p-3.5 transition hover:-translate-y-0.5 hover:shadow-md ${
                                  draggedId === p.id ? "opacity-50" : ""
                                }`}
                              >
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      PRIORITY_STYLES[p.priority] ||
                                      PRIORITY_STYLES.Media
                                    }`}
                                  >
                                    {p.priority}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Eliminar ${p.name}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteProspect?.(p.id);
                                    }}
                                    className="text-text-muted cursor-pointer rounded-lg p-1 transition hover:bg-red-50 hover:text-red-600"
                                  >
                                    <CrmIcon
                                      name="trash"
                                      className="h-3.5 w-3.5"
                                    />
                                  </button>
                                </div>
                                <h4 className="text-navy-ink text-sm font-bold">
                                  {p.name}
                                </h4>
                                <p className="text-text-muted text-xs font-medium">
                                  {p.company || "Sin empresa"}
                                </p>
                                <select
                                  value={p.stage}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    onUpdateStage?.(p.id, e.target.value)
                                  }
                                  className="crm-input bg-bg-main mt-2.5 w-full px-2.5 py-1.5 text-xs"
                                >
                                  {ALL_STAGES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                                <div className="border-border/60 mt-3 flex items-center justify-between border-t pt-2.5 text-xs font-bold">
                                  <span className="crm-tabular text-navy-ink">
                                    {formatArs(p._amountArs)}
                                  </span>
                                  <span className="crm-tabular text-accent rounded-md bg-sky-50 px-2 py-0.5 text-[11px]">
                                    {p.policiesCount || p.policies?.length || 0}{" "}
                                    pól.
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
                <div className="crm-surface overflow-x-auto rounded-2xl border">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead>
                      <tr className="border-border bg-slate-50/90 text-text-muted border-b text-[11px] font-bold tracking-wider uppercase">
                        <th className="px-5 py-3.5">Prospecto</th>
                        <th className="px-4 py-3.5">DNI / CUIL</th>
                        <th className="px-4 py-3.5">Etapa</th>
                        <th className="px-4 py-3.5">Prioridad</th>
                        <th className="px-4 py-3.5">Cobertura y prima</th>
                        <th className="px-4 py-3.5">Vencimiento</th>
                        <th className="px-4 py-3.5 text-right">Total ARS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-border/60 divide-y">
                      {filteredProspects.map((p) => {
                        const policies = Array.isArray(p.policies)
                          ? p.policies
                          : [];
                        const firstPolicy = policies[0];
                        const coverageLabel =
                          firstPolicy?.plan ||
                          firstPolicy?.carrier ||
                          p.planTitle ||
                          "Sin cobertura";

                        return (
                          <tr
                            key={p.id}
                            onClick={() => onSelectProspect?.(p)}
                            className="cursor-pointer transition hover:bg-sky-50/50"
                          >
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <div className="from-navy-header to-navy-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white">
                                  {getInitials(p.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-navy-ink truncate font-semibold">
                                    {p.name}
                                  </p>
                                  <p className="text-text-muted truncate text-xs">
                                    {p.company || p.email || "Sin detalle"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="crm-tabular text-text-main px-4 py-3 text-xs font-medium">
                              {p.dniCuil || "—"}
                            </td>
                            <td className="px-4 py-3 text-xs font-medium">
                              {p.stage}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  PRIORITY_STYLES[p.priority] ||
                                  PRIORITY_STYLES.Media
                                }`}
                              >
                                {p.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <p className="text-navy-ink font-semibold">
                                {coverageLabel}
                              </p>
                              <p className="crm-tabular text-text-muted text-[11px]">
                                {policies.length > 0
                                  ? `Prima: ${formatArs(p._amountArs)}${
                                      policies.length > 1
                                        ? ` • +${policies.length - 1} pól.`
                                        : ""
                                    }`
                                  : "Sin pólizas cargadas"}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`crm-expiry-badge ${p._expiry.caseClass} inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold`}
                              >
                                {p._expiry.label}
                              </span>
                            </td>
                            <td className="crm-tabular text-navy-ink px-4 py-3 text-right text-xs font-bold">
                              {formatArs(p._amountArs)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
