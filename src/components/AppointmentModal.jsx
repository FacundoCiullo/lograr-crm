import { useEffect, useMemo, useRef, useState } from "react";

const SLOT_MINUTES = 30;

const MORNING_SLOTS = Array.from({ length: 12 }, (_, i) => {
  const total = 8 * 60 + i * SLOT_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const AFTERNOON_SLOTS = Array.from({ length: 12 }, (_, i) => {
  const total = 14 * 60 + i * SLOT_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const ALL_SLOTS = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];

const MEETING_TYPES = [
  "1ª Reunión",
  "2ª Reunión",
  "Revisión de Plan",
  "Firma de alta",
  "Renovación de póliza",
];

function timeToMinutes(hhmm) {
  const [h, m] = (hhmm || "08:00").split(":").map(Number);
  return h * 60 + m;
}

export function AppointmentModal({
  open,
  appointments = [],
  prospects = [],
  initialClientName = "",
  initialDate = "2027-01-01",
  initialTime = "10:00",
  onClose,
  onSave,
}) {
  const [clientName, setClientName] = useState("");
  const [apptDate, setApptDate] = useState(initialDate);
  const [slotTime, setSlotTime] = useState(initialTime);
  const [durationMin, setDurationMin] = useState(30);
  const [meetingType, setMeetingType] = useState("1ª Reunión");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");

  const backdropMouseDownRef = useRef(false);

  const clientOptions = useMemo(() => {
    const names = Array.from(
      new Set((Array.isArray(prospects) ? prospects : []).map((p) => p?.name).filter(Boolean))
    );
    return names;
  }, [prospects]);

  useEffect(() => {
    if (!open) return;
    setClientName(initialClientName || clientOptions[0] || "Alejandro Roldán");
    setApptDate(initialDate || new Date().toISOString().slice(0, 10));
    setSlotTime(initialTime || "10:00");
    setDurationMin(30);
    setMeetingType("1ª Reunión");
    setTopic("");
    setError("");
  }, [open, initialClientName, initialDate, initialTime, clientOptions]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const hasCollision = (targetDate, startTime, duration) => {
    const newStart = timeToMinutes(startTime);
    const newEnd = newStart + Number(duration);
    return appointments
      .filter((a) => a.date === targetDate)
      .some((appt) => {
        const start = timeToMinutes(appt.time);
        const end = start + Number(appt.durationMin || SLOT_MINUTES);
        return newStart < end && newEnd > start;
      });
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError("Seleccioná o ingresá un prospecto.");
      return;
    }
    if (hasCollision(apptDate, slotTime, durationMin)) {
      setError("Ese horario se superpone con otro turno ya reservado.");
      return;
    }
    const detail = topic.trim() ? `${meetingType} — ${topic.trim()}` : meetingType;
    void onSave?.({
      id: String(Date.now()),
      date: apptDate,
      time: slotTime,
      durationMin: Number(durationMin),
      clientName: clientName.trim(),
      topic: detail,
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
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-4"
    >
      <form
        onSubmit={handleCreate}
        role="dialog"
        aria-modal="true"
        className="crm-surface w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3>Reservar turno</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-text-muted hover:text-text-main cursor-pointer rounded-lg px-2 py-1 hover:bg-slate-100"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        <div className="space-y-1">
          <label htmlFor="appt-modal-client" className="crm-label-micro block">
            Prospecto o cliente
          </label>
          <select
            id="appt-modal-client"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="crm-input w-full font-medium"
          >
            {clientOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            {clientName && !clientOptions.includes(clientName) && (
              <option value={clientName}>{clientName}</option>
            )}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="appt-modal-date" className="crm-label-micro block">
              Día
            </label>
            <input
              id="appt-modal-date"
              type="date"
              value={apptDate}
              onChange={(e) => setApptDate(e.target.value)}
              className="crm-input w-full"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="appt-modal-time" className="crm-label-micro block">
              Hora
            </label>
            <select
              id="appt-modal-time"
              value={slotTime}
              onChange={(e) => setSlotTime(e.target.value)}
              className="crm-input w-full tabular-nums"
            >
              {ALL_SLOTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="appt-modal-duration" className="crm-label-micro block">
              Duración
            </label>
            <select
              id="appt-modal-duration"
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
              className="crm-input w-full"
            >
              <option value={30}>30 minutos</option>
              <option value={60}>60 minutos</option>
              <option value={90}>90 minutos</option>
              <option value={120}>120 minutos</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="appt-modal-type" className="crm-label-micro block">
              Tipo de reunión
            </label>
            <select
              id="appt-modal-type"
              value={meetingType}
              onChange={(e) => setMeetingType(e.target.value)}
              className="crm-input w-full"
            >
              {MEETING_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="appt-modal-topic" className="crm-label-micro block">
            Motivo o nota
          </label>
          <input
            id="appt-modal-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Motivo o nota breve"
            className="crm-input w-full"
          />
        </div>

        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-semibold"
          >
            Cancelar
          </button>
          <button type="submit" className="crm-btn-accent">
            Confirmar turno
          </button>
        </div>
      </form>
    </div>
  );
}
