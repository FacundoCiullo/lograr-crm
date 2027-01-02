import { useEffect, useMemo, useState } from "react";
import { CrmIcon } from "./CrmIcon";

// ============================================================================
// 1. MODAL DE TURNO / REUNIÓN CON ACCESO A CLIENTE
// ============================================================================
export function AppointmentModal({
  open,
  initialData = null,
  prospects = [],
  defaultDate = "",
  defaultClientName = "",
  onClose,
  onSave,
  onDelete,
  onOpenProspectByName,
}) {
  const [clientName, setClientName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [durationMin, setDurationMin] = useState(30);
  const [topic, setTopic] = useState("Primera reunión");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClientName(initialData?.clientName || defaultClientName || "");
    setDate(
      initialData?.date || defaultDate || new Date().toISOString().slice(0, 10)
    );
    setTime(initialData?.time || "10:00");
    setDurationMin(Number(initialData?.durationMin || 30));
    setTopic(initialData?.topic || "Primera reunión");
    setNotes(initialData?.notes || "");
    setSaving(false);
  }, [open, initialData, defaultDate, defaultClientName]);

  const matchedProspect = useMemo(() => {
    const q = String(clientName || "").trim().toLowerCase();
    if (!q) return null;
    return (
      (prospects || []).find(
        (p) => !p?.archived && String(p?.name || "").trim().toLowerCase() === q
      ) || null
    );
  }, [prospects, clientName]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clientName.trim() || !date) return;

    setSaving(true);
    try {
      await onSave?.({
        ...(initialData || {}),
        clientName: clientName.trim(),
        prospectId: matchedProspect?.id || initialData?.prospectId || null,
        date,
        time: time || "10:00",
        durationMin: Number(durationMin || 30),
        topic: topic.trim() || "Seguimiento",
        notes: notes.trim(),
      });
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
    >
      <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
        <div className="bg-navy-header flex items-center justify-between px-5 py-3.5 text-white">
          <h3 className="text-sm font-bold text-white">
            {initialData?.id ? "Editar reunión" : "Nueva reunión"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <CrmIcon name="close" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5 text-xs">
          <div>
            <label className="crm-label-micro mb-1 block">Cliente / Prospecto</label>
            <input
              type="text"
              required
              list="appointment-prospects-list"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Nombre del cliente..."
              className="crm-input bg-bg-main w-full text-xs"
            />
            <datalist id="appointment-prospects-list">
              {(prospects || [])
                .filter((p) => !p?.archived && p?.name)
                .map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="crm-label-micro mb-1 block">Fecha</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="crm-input bg-bg-main w-full text-xs"
              />
            </div>
            <div>
              <label className="crm-label-micro mb-1 block">Hora</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="crm-input bg-bg-main w-full text-xs"
              />
            </div>
            <div>
              <label className="crm-label-micro mb-1 block">Duración (min)</label>
              <input
                type="number"
                min="10"
                step="5"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="crm-input bg-bg-main w-full text-xs"
              />
            </div>
          </div>

          <div>
            <label className="crm-label-micro mb-1 block">Motivo / Etapa</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Primera reunión, 2ª reunión, Seguimiento..."
              className="crm-input bg-bg-main w-full text-xs"
            />
          </div>

          <div>
            <label className="crm-label-micro mb-1 block">Notas</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="crm-input bg-bg-main w-full text-xs"
            />
          </div>

          <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
            <div className="flex items-center gap-2">
              {initialData?.id && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(initialData.id);
                    onClose?.();
                  }}
                  className="cursor-pointer rounded-xl border border-red-200 px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50"
                >
                  Eliminar
                </button>
              )}

              {matchedProspect && onOpenProspectByName && (
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onOpenProspectByName(matchedProspect.name);
                  }}
                  className="border-accent text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold"
                >
                  <CrmIcon name="user" className="h-3.5 w-3.5" />
                  Ver cliente
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border-border text-text-muted cursor-pointer rounded-xl border px-3.5 py-1.5 font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="crm-btn-accent cursor-pointer rounded-xl px-4 py-1.5 font-semibold disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
