import { useMemo, useState } from "react";

const MORNING_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const total = 8 * 60 + i * 15;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const AFTERNOON_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const total = 14 * 60 + i * 15;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const MEETING_TYPES = [
  "1ª Reunión",
  "2ª Reunión",
  "Revisión de Plan",
  "Firma de alta",
  "Renovación de póliza",
];

const ROW_HEIGHT = 36;

function timeToMinutes(hhmm) {
  const [h, m] = (hhmm || "08:00").split(":").map(Number);
  return h * 60 + m;
}

export function AgendaView({
  appointments = [],
  prospects = [],
  initialDate = "2026-12-25",
  onAddAppointment,
  onDeleteAppointment,
}) {
  const [date, setDate] = useState(initialDate);
  const [modalOpen, setModalOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [apptDate, setApptDate] = useState(initialDate);
  const [slotTime, setSlotTime] = useState("10:00");
  const [durationMin, setDurationMin] = useState(30);
  const [meetingType, setMeetingType] = useState("1ª Reunión");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");

  const dayAppointments = useMemo(
    () => appointments.filter((a) => a.date === date),
    [appointments, date]
  );

  const openModalForSlot = (time = "10:00") => {
    setClientName(prospects[0]?.name || "Alejandro Roldán");
    setApptDate(date);
    setSlotTime(time);
    setDurationMin(30);
    setMeetingType("1ª Reunión");
    setTopic("");
    setError("");
    setModalOpen(true);
  };

  const hasCollision = (targetDate, startTime, duration) => {
    const newStart = timeToMinutes(startTime);
    const newEnd = newStart + Number(duration);
    return appointments
      .filter((a) => a.date === targetDate)
      .some((appt) => {
        const start = timeToMinutes(appt.time);
        const end = start + Number(appt.durationMin || 30);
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
    onAddAppointment?.({
      id: String(Date.now()),
      date: apptDate,
      time: slotTime,
      durationMin: Number(durationMin),
      clientName: clientName.trim(),
      topic: detail,
    });
    setDate(apptDate);
    setModalOpen(false);
  };

  const renderColumn = (slots, colStartMinutes) => {
    const totalHeight = slots.length * ROW_HEIGHT;

    const placedBlocks = dayAppointments
      .map((appt) => {
        const startMin = timeToMinutes(appt.time);
        const endMin = startMin + Number(appt.durationMin || 30);
        const colEndMinutes = colStartMinutes + slots.length * 15;
        if (endMin <= colStartMinutes || startMin >= colEndMinutes) return null;

        const top = ((startMin - colStartMinutes) / 15) * ROW_HEIGHT;
        const height = Math.max(
          ROW_HEIGHT - 4,
          ((Math.min(endMin, colEndMinutes) - Math.max(startMin, colStartMinutes)) / 15) *
            ROW_HEIGHT -
            4
        );
        return { appt, top, height };
      })
      .filter(Boolean);

    return (
      <div
        className="relative rounded-2xl border border-slate-200 bg-white px-4 py-2 shadow-2xs"
        style={{ height: `${totalHeight + 16}px` }}
      >
        {slots.map((slot, idx) => {
          const slotMin = timeToMinutes(slot);
          const isOccupied = dayAppointments.some((appt) => {
            const start = timeToMinutes(appt.time);
            const end = start + Number(appt.durationMin || 30);
            return slotMin >= start && slotMin < end;
          });

          return (
            <div
              key={slot}
              style={{ top: `${idx * ROW_HEIGHT + 8}px`, height: `${ROW_HEIGHT}px` }}
              className="absolute inset-x-4 flex items-center justify-between border-b border-slate-100"
            >
              <span className="font-mono text-[11px] font-medium text-slate-400">
                {slot}
              </span>
              {!isOccupied && (
                <button
                  type="button"
                  onClick={() => openModalForSlot(slot)}
                  className="cursor-pointer text-xs font-semibold text-[#0082c8] hover:underline"
                >
                  Reservar
                </button>
              )}
            </div>
          );
        })}

        {placedBlocks.map(({ appt, top, height }) => (
          <div
            key={appt.id}
            style={{ top: `${top + 10}px`, height: `${height}px` }}
            className="group absolute left-16 right-4 z-10 flex items-start justify-between rounded-xl border border-sky-300 bg-sky-100/85 px-3.5 py-2 text-left shadow-2xs"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#0f1c2e]">
                {appt.time} ({appt.durationMin}m) • {appt.clientName || appt.title}
              </p>
              <p className="truncate text-[11px] text-slate-600">
                {appt.topic || "Reunión de cartera"}
              </p>
            </div>
            {onDeleteAppointment && (
              <button
                type="button"
                onClick={() => onDeleteAppointment(appt.id)}
                className="ml-2 hidden cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-500 hover:bg-white/70 hover:text-red-600 group-hover:inline-flex"
                title="Cancelar turno"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="mx-auto max-w-[1440px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Fecha
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-[#0f1c2e]"
          />
        </div>

        <button
          type="button"
          onClick={() => openModalForSlot("10:00")}
          className="cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#006da8]"
        >
          + Reservar horario
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {renderColumn(MORNING_SLOTS, 8 * 60)}
        {renderColumn(AFTERNOON_SLOTS, 14 * 60)}
      </div>

      {modalOpen && (
        <div
          onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1c2e]">Reservar turno</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <select
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f1c2e]"
            >
              {prospects.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
              {!prospects.some((p) => p.name === clientName) && clientName && (
                <option value={clientName}>{clientName}</option>
              )}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f1c2e]"
              />
              <select
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f1c2e]"
              >
                {[...MORNING_SLOTS, ...AFTERNOON_SLOTS].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f1c2e]"
              >
                <option value={15}>15 minutos</option>
                <option value={30}>30 minutos</option>
                <option value={45}>45 minutos</option>
                <option value={60}>60 minutos</option>
                <option value={90}>90 minutos</option>
              </select>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f1c2e]"
              >
                {MEETING_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Motivo o nota breve"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f1c2e]"
            />

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2 text-xs font-bold text-white hover:bg-[#006da8]"
              >
                Confirmar turno
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
