import { useMemo, useState } from "react";
import { CrmIcon } from "./ui/CrmIcon";

// ============================================================================
// 1. CONSTANTES DE SEVERIDAD Y FILTROS
// ============================================================================
const SEVERITY_BADGE = {
  urgent: "crm-case-pill case-urgent",
  high: "crm-case-pill case-high",
  followup: "crm-case-pill case-followup",
};

const SEVERITY_LABEL = {
  urgent: "Urgente",
  high: "Alta",
  followup: "Seguimiento",
};

// ============================================================================
// 2. BANDEJA DE ALERTAS CON ACCESO DIRECTO A CLIENTE
// ============================================================================
export function AlertsInbox({
  alerts = [],
  onToggleAlertRead,
  onMarkAllAlertsRead,
  onArchiveAlert,
  onDeleteAlert,
  onToggleAlertMute,
  onOpenAlertTarget,
}) {
  const [filter, setFilter] = useState("unread");
  const [query, setQuery] = useState("");

  const visibleAlerts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (Array.isArray(alerts) ? alerts : [])
      .filter((a) => !a?.archived)
      .filter((a) => {
        if (filter === "unread") return !a.read && !a.muted;
        if (filter === "muted") return Boolean(a.muted);
        return true;
      })
      .filter((a) => {
        if (!q) return true;
        return (
          String(a.title || "").toLowerCase().includes(q) ||
          String(a.message || "").toLowerCase().includes(q) ||
          String(a.clientName || "").toLowerCase().includes(q)
        );
      });
  }, [alerts, filter, query]);

  const unreadCount = (alerts || []).filter(
    (a) => !a?.archived && !a?.muted && !a?.read
  ).length;

  return (
    <div className="space-y-4">
      {/* ====================================================================
          3. BARRA DE FILTROS Y ACCIONES MASIVAS
          ==================================================================== */}
      <div className="crm-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "unread", label: `Sin leer (${unreadCount})` },
            { id: "all", label: "Todas" },
            { id: "muted", label: "Silenciadas" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-navy-header text-white"
                  : "bg-bg-main text-text-main hover:bg-slate-200/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar alerta o cliente..."
            className="crm-input bg-bg-main w-60 text-xs"
          />
          {onMarkAllAlertsRead && unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllAlertsRead}
              className="border-border text-accent hover:bg-sky-50 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold"
            >
              Marcar todo leído
            </button>
          )}
        </div>
      </div>

      {/* ====================================================================
          4. LISTADO DE ALERTAS
          ==================================================================== */}
      {visibleAlerts.length === 0 ? (
        <div className="crm-surface text-text-muted rounded-2xl border p-8 text-center text-xs">
          No hay alertas en este filtro.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleAlerts.map((alertItem) => {
            const canOpenClient = Boolean(
              alertItem?.prospectId || alertItem?.clientName
            );
            const badgeClass =
              SEVERITY_BADGE[alertItem?.severity] || SEVERITY_BADGE.followup;
            const badgeLabel =
              SEVERITY_LABEL[alertItem?.severity] || "Aviso";

            return (
              <div
                key={alertItem.id}
                className={`crm-surface flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  alertItem.read ? "opacity-75" : ""
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${badgeClass}`}
                    >
                      {badgeLabel}
                    </span>
                    <h3 className="text-navy-ink text-sm font-bold">
                      {alertItem.title || "Alerta"}
                    </h3>
                    {alertItem.muted && (
                      <span className="border-border bg-bg-main text-text-muted rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                        Silenciada
                      </span>
                    )}
                  </div>
                  <p className="text-text-muted text-xs">
                    {alertItem.message || ""}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {canOpenClient && onOpenAlertTarget && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAlertTarget({
                          view: "prospects",
                          prospectId: alertItem.prospectId || null,
                          clientName: alertItem.clientName || "",
                          sourceAlertId: alertItem.id,
                        })
                      }
                      className="border-accent text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    >
                      <CrmIcon name="user" className="h-3.5 w-3.5" />
                      Ver cliente
                    </button>
                  )}

                  {onToggleAlertRead && (
                    <button
                      type="button"
                      onClick={() => onToggleAlertRead(alertItem)}
                      className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {alertItem.read ? "Marcar no leída" : "Leída"}
                    </button>
                  )}

                  {onToggleAlertMute && (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleAlertMute(alertItem, !alertItem.muted)
                      }
                      className="border-border text-text-muted hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {alertItem.muted ? "Activar" : "Silenciar"}
                    </button>
                  )}

                  {onArchiveAlert && (
                    <button
                      type="button"
                      onClick={() => onArchiveAlert(alertItem.id)}
                      className="border-border text-text-muted hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      Archivar
                    </button>
                  )}

                  {onDeleteAlert && (
                    <button
                      type="button"
                      onClick={() => onDeleteAlert(alertItem.id)}
                      aria-label="Eliminar alerta"
                      className="cursor-pointer rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <CrmIcon name="trash" className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
