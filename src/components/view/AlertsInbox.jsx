import { useMemo, useState } from "react";
import { CrmIcon } from "../ui/CrmIcon";

// ============================================================================
// 1. PESTAÑAS SUPERIORES (SIN PRÓXIMAS REUNIONES + HISTORIAL AISLADO)
// ============================================================================
const CATEGORY_TABS = [
  {
    id: "messages",
    label: "Mensajes / Alertas",
    icon: "bell",
    badgeClass: "bg-sky-100 text-sky-800",
  },
  {
    id: "expirations",
    label: "Próximos vencimientos",
    icon: "briefcase",
    badgeClass: "bg-rose-100 text-rose-800",
  },
];

const READ_FILTERS = [
  { id: "all", label: "Todas" },
  { id: "unread", label: "No leídas" },
  { id: "read", label: "Leídas" },
];

function getCategoryForAlert(alert) {
  return alert?.type === "policy_due" ? "expirations" : "messages";
}

function getAlertBadge(type) {
  switch (type) {
    case "policy_due":
      return { text: "Vencimiento", cls: "case-high" };
    case "docs_missing":
      return { text: "Falta doc.", cls: "case-urgent" };
    case "missing_policy":
      return { text: "Sin póliza", cls: "case-high" };
    case "proposal_stale":
      return { text: "Propuesta", cls: "case-followup" };
    case "reschedule_no_appt":
      return { text: "Sin turno", cls: "case-followup" };
    case "follow_up":
      return { text: "Seguimiento", cls: "case-normal" };
    default:
      return { text: "Alerta", cls: "case-muted" };
  }
}

function getDetailChips(alert) {
  const chips = [];
  const d = alert?.details || {};

  if (alert?.type === "policy_due") {
    if (d.productName) chips.push(`Producto: ${d.productName}`);
    if (d.policyNumber) chips.push(`Póliza #${d.policyNumber}`);
    if (d.expiresAt) chips.push(`Vence: ${d.expiresAt}`);
    if (typeof d.daysLeft === "number") {
      chips.push(
        d.daysLeft < 0
          ? `Vencida hace ${Math.abs(d.daysLeft)}d`
          : d.daysLeft === 0
            ? "Vence hoy"
            : `En ${d.daysLeft}d`
      );
    }
  }
  if (typeof d.daysAgo === "number") chips.push(`Sin movimiento: ${d.daysAgo}d`);
  if (d.stage) chips.push(`Etapa: ${d.stage}`);
  if (typeof d.documentsCount === "number") {
    chips.push(`Docs: ${d.documentsCount}`);
  }
  return chips;
}

function formatAlertDate(alert) {
  const sec = alert?.updatedAt?.seconds || alert?.createdAt?.seconds;
  if (!sec) return alert?.targetDate || "";
  const dt = new Date(sec * 1000);
  return dt.toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
}

// ============================================================================
// 2. COMPONENTE BANDEJA: ESTADO, FILTROS Y CONTEOS
// ============================================================================
export function AlertsInbox({
  alerts = [],
  onToggleAlertRead,
  onMarkAllAlertsRead,
  onArchiveAlert,
  onDeleteAlert,
  onOpenAlertTarget,
}) {
  const [activeCategory, setActiveCategory] = useState("messages");
  const [isHistoryTab, setIsHistoryTab] = useState(false);
  const [readFilter, setReadFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);

  const { inboxAlerts, historyAlerts } = useMemo(() => {
    const inbox = [];
    const history = [];
    for (const a of alerts) {
      if (a?.archived) history.push(a);
      else inbox.push(a);
    }
    return { inboxAlerts: inbox, historyAlerts: history };
  }, [alerts]);

  const categoryCounts = useMemo(() => {
    const counts = { messages: 0, expirations: 0 };
    const unread = { messages: 0, expirations: 0 };
    for (const a of inboxAlerts) {
      const cat = getCategoryForAlert(a);
      counts[cat] += 1;
      if (!a.read) unread[cat] += 1;
    }
    return { counts, unread };
  }, [inboxAlerts]);

  const basePool = isHistoryTab
    ? historyAlerts
    : inboxAlerts.filter((a) => getCategoryForAlert(a) === activeCategory);

  const readCounts = useMemo(() => {
    const read = basePool.filter((a) => Boolean(a.read)).length;
    const unread = basePool.length - read;
    return { all: basePool.length, unread, read };
  }, [basePool]);

  const visibleAlerts = useMemo(() => {
    const list = basePool.filter((a) => {
      if (readFilter === "unread") return !a.read;
      if (readFilter === "read") return Boolean(a.read);
      return true;
    });
    return list.slice().sort((a, b) => {
      if (Boolean(a.read) !== Boolean(b.read)) return a.read ? 1 : -1;
      const ta = a.updatedAt?.seconds || a.createdAt?.seconds || 0;
      const tb = b.updatedAt?.seconds || b.createdAt?.seconds || 0;
      return tb - ta;
    });
  }, [basePool, readFilter]);

  const totalUnreadInbox = inboxAlerts.filter((a) => !a.read).length;

  return (
    <div className="crm-surface overflow-hidden rounded-2xl border">
      {/* ====================================================================
          3. BARRA DE PESTAÑAS (CATEGORÍAS + HISTORIAL SEPARADO)
          ==================================================================== */}
      <div className="border-border flex flex-wrap items-stretch justify-between border-b bg-slate-50/70">
        <div className="flex flex-wrap items-stretch">
          {CATEGORY_TABS.map((tab) => {
            const active = !isHistoryTab && activeCategory === tab.id;
            const total = categoryCounts.counts[tab.id];
            const unread = categoryCounts.unread[tab.id];

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setIsHistoryTab(false);
                  setActiveCategory(tab.id);
                  setReadFilter("all");
                }}
                className={`relative flex min-w-[210px] cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition ${
                  active
                    ? "bg-bg-card text-navy-ink font-bold"
                    : "text-text-muted hover:bg-white/70 hover:text-navy-ink"
                }`}
              >
                <CrmIcon name={tab.icon} className="h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs">{tab.label}</span>
                    <span
                      className={`crm-tabular rounded-md px-1.5 py-0.5 text-[10px] font-bold ${tab.badgeClass}`}
                    >
                      {unread} sin leer · {total}
                    </span>
                  </div>
                </div>
                {active && (
                  <span className="bg-accent absolute inset-x-0 bottom-0 h-[3px] rounded-t-full" />
                )}
              </button>
            );
          })}

          <div className="border-border flex items-stretch border-l pl-2">
            <button
              type="button"
              onClick={() => {
                setIsHistoryTab(true);
                setReadFilter("all");
              }}
              className={`relative flex min-w-[165px] cursor-pointer items-center gap-2.5 px-4 py-3.5 text-left transition ${
                isHistoryTab
                  ? "bg-bg-card text-navy-ink font-bold"
                  : "text-text-muted hover:bg-white/70 hover:text-navy-ink"
              }`}
            >
              <CrmIcon name="archive" className="h-4 w-4 shrink-0" />
              <span className="text-xs">Historial</span>
              <span className="crm-tabular rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                {historyAlerts.length}
              </span>
              {isHistoryTab && (
                <span className="bg-navy-header absolute inset-x-0 bottom-0 h-[3px] rounded-t-full" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================================
          4. SUB-BARRA DE LECTURA (TODAS / NO LEÍDAS / LEÍDAS)
          ==================================================================== */}
      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {READ_FILTERS.map((f) => {
            const active = readFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setReadFilter(f.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-navy-header text-white"
                    : "bg-slate-100 text-text-muted hover:text-navy-ink"
                }`}
              >
                {f.label}{" "}
                <span className="crm-tabular ml-1 opacity-85">
                  {readCounts[f.id]}
                </span>
              </button>
            );
          })}
        </div>

        {!isHistoryTab && totalUnreadInbox > 0 && onMarkAllAlertsRead && (
          <button
            type="button"
            onClick={onMarkAllAlertsRead}
            className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
          >
            Marcar todas leídas
          </button>
        )}
      </div>

      {/* ====================================================================
          5. LISTADO DE ALERTAS Y ACCIONES (AGENDAR -> AGENDA + MODAL)
          ==================================================================== */}
      {visibleAlerts.length === 0 ? (
        <div className="text-text-muted px-4 py-10 text-center text-xs">
          {isHistoryTab
            ? "No hay alertas en el historial con este filtro."
            : "No hay alertas en esta pestaña con este filtro."}
        </div>
      ) : (
        <div className="divide-border divide-y">
          {visibleAlerts.map((alert) => {
            const isRead = Boolean(alert.read);
            const isExpanded = expandedId === alert.id;
            const badge = getAlertBadge(alert.type);
            const detailChips = getDetailChips(alert);
            const hasSchedule = Boolean(
              alert.targetView === "agenda" ||
                alert.appointmentId ||
                alert.prospectId ||
                alert.clientName
            );
            const hasClient = Boolean(alert.prospectId || alert.clientName);

            return (
              <div
                key={alert.id}
                className={`transition ${
                  isRead ? "bg-bg-main/50" : "bg-bg-card"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isRead}
                      onChange={(e) =>
                        onToggleAlertRead?.(alert.id, e.target.checked)
                      }
                      aria-label={`Marcar "${alert.title}" como leída`}
                      className="h-4 w-4 shrink-0 cursor-pointer accent-sky-600"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : alert.id)
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span
                        className={`crm-case-pill shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                      <span
                        className={`text-navy-ink shrink-0 text-xs ${
                          isRead ? "font-medium opacity-75" : "font-bold"
                        }`}
                      >
                        {alert.clientName || "Sistema"}
                      </span>
                      <span className="text-text-muted truncate text-xs">
                        — {alert.title}
                      </span>
                    </button>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="crm-tabular text-text-muted mr-1 text-[11px]">
                      {formatAlertDate(alert)}
                    </span>

                    {hasClient && (
                      <button
                        type="button"
                        onClick={() => onOpenAlertTarget?.(alert, "client")}
                        className="border-border bg-bg-main text-navy-ink hover:bg-sky-50 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                      >
                        Cliente
                      </button>
                    )}

                    {hasSchedule && (
                      <button
                        type="button"
                        onClick={() => onOpenAlertTarget?.(alert, "agenda")}
                        className="crm-btn-accent px-2.5 py-1 text-[11px]"
                      >
                        Agendar
                      </button>
                    )}

                    {!isHistoryTab ? (
                      <button
                        type="button"
                        onClick={() => onArchiveAlert?.(alert.id, true)}
                        className="border-border text-text-muted hover:bg-slate-100 hover:text-navy-ink cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                      >
                        A historial
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onArchiveAlert?.(alert.id, false)}
                          className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Retomar
                        </button>
                        {onDeleteAlert && (
                          <button
                            type="button"
                            onClick={() => onDeleteAlert(alert.id)}
                            aria-label={`Eliminar definitivamente ${alert.title}`}
                            className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                          >
                            Eliminar
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* ================================================================
                    6. DETALLE EXPANDIBLE DE LA ALERTA
                    ================================================================ */}
                {isExpanded && (
                  <div className="border-border/70 bg-bg-main/70 space-y-2 border-t px-11 py-3 text-xs">
                    <p className="text-navy-ink font-medium">{alert.message}</p>
                    {detailChips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {detailChips.map((chip) => (
                          <span
                            key={chip}
                            className="border-border bg-bg-card text-navy-ink rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
