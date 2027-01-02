import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "./CrmIcon";

// ============================================================================
// 1. CONSTANTES, HORARIOS Y CATÁLOGOS
// ============================================================================
const SLOT_MINUTES = 30;
const ROW_HEIGHT = 48;

// Altura fija de la card "Reuniones del día" (haya o no reuniones)
const DAY_CARD_HEIGHT = 558;
// Altura total de la columna izquierda (Reloj ~116 + gap 20 + MiniCal ~312 + gap 20 + DayCard 500)
const AGENDA_HEIGHT = 968;

const HOURS = Array.from({ length: 13 }, (_, i) => 8 + i); // 08:00 a 20:00
const ALL_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const total = 8 * 60 + i * SLOT_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`;
});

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

const PRIORITIES = ["Urgente", "Alta", "Media", "Baja"];

const MEETING_TYPES = [
  { label: "1ª Reunión", caseClass: "case-normal" },
  { label: "2ª Reunión", caseClass: "case-followup" },
  { label: "Revisión de Plan", caseClass: "case-success" },
  { label: "Firma de alta", caseClass: "case-high" },
  { label: "Renovación de póliza", caseClass: "case-urgent" },
];

const WEEKDAYS_ES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// ============================================================================
// 2. HELPERS DE FECHA, HORA Y CLASIFICACIÓN
// ============================================================================
function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm || "08:00").split(":").map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso) {
  const [y, m, d] = String(iso || "2027-01-01").split("-").map(Number);
  return new Date(y || 2027, (m || 1) - 1, d || 1);
}

function getMondayOfWeek(iso) {
  const base = parseIsoDate(iso);
  const day = base.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return base;
}

function getWeekNumber(iso) {
  const date = parseIsoDate(iso);
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
}

function parseTopic(topic = "") {
  const raw = String(topic || "");
  const match = MEETING_TYPES.find((t) =>
    raw.toLowerCase().startsWith(t.label.toLowerCase())
  );
  if (!match) {
    return {
      meta: MEETING_TYPES[0],
      typeLabel: MEETING_TYPES[0].label,
      note: raw,
    };
  }
  const rest = raw.slice(match.label.length).replace(/^\s*[—-]\s*/, "");
  return { meta: match, typeLabel: match.label, note: rest };
}

function resolveCaseClass(appt, prospectMetaMap) {
  if (appt?.muted) return "case-muted";
  const priority = prospectMetaMap.get(appt?.clientName)?.priority;
  if (priority === "Urgente") return "case-urgent";
  if (priority === "Alta") return "case-high";
  return parseTopic(appt?.topic).meta.caseClass;
}

function getDayItemState(appt, now) {
  if (appt?.muted) return "muted";
  const todayIso = toIsoDate(now);
  if (appt.date < todayIso) return "done";
  if (appt.date > todayIso) return "upcoming";

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = timeToMinutes(appt.time);
  const endMin = startMin + Number(appt.durationMin || SLOT_MINUTES);

  if (nowMin >= endMin) return "done";
  if (nowMin >= startMin && nowMin < endMin) return "live";
  return "upcoming";
}

export function AgendaView({
  appointments = [],
  prospects = [],
  initialDate = "2027-01-01",
  onAddAppointment,
  onUpdateAppointment,
  onDeleteAppointment,
}) {
  // ==========================================================================
  // 3. ESTADO, RELOJ Y MEMOS DERIVADOS
  // ==========================================================================
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [miniMonth, setMiniMonth] = useState(() => {
    const d = parseIsoDate(initialDate);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Filtros separados arriba (sin tipo de reunión)
  const [stageFilter, setStageFilter] = useState("Todas");
  const [priorityFilter, setPriorityFilter] = useState("Todas");

  // Reloj digital en tiempo real
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Modal de nueva reserva
  const [createOpen, setCreateOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [apptDate, setApptDate] = useState(initialDate);
  const [slotTime, setSlotTime] = useState("10:00");
  const [durationMin, setDurationMin] = useState(30);
  const [meetingType, setMeetingType] = useState("1ª Reunión");
  const [topic, setTopic] = useState("");
  const [createError, setCreateError] = useState("");

  // Modal de detalle / editar / reagendar con mute
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:00");
  const [editDuration, setEditDuration] = useState(30);
  const [editType, setEditType] = useState("1ª Reunión");
  const [editNote, setEditNote] = useState("");
  const [detailError, setDetailError] = useState("");

  const createBackdropRef = useRef(false);
  const detailBackdropRef = useRef(false);

  const prospectMetaMap = useMemo(() => {
    const map = new Map();
    for (const p of prospects) {
      if (p?.name) {
        map.set(p.name, {
          stage: p.stage || "Contactar prospecto",
          priority: p.priority || "Media",
        });
      }
    }
    return map;
  }, [prospects]);

  const weekDays = useMemo(() => {
    const monday = getMondayOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        iso: toIsoDate(d),
        dayNum: d.getDate(),
        label: WEEKDAYS_ES[i],
        isToday: toIsoDate(d) === toIsoDate(now),
      };
    });
  }, [selectedDate, now]);

  const weekHeaderLabel = useMemo(() => {
    const first = parseIsoDate(weekDays[0].iso);
    const last = parseIsoDate(weekDays[6].iso);
    const monthFmt = new Intl.DateTimeFormat("es-AR", { month: "long" });
    const m1 = monthFmt.format(first);
    const m2 = monthFmt.format(last);
    if (first.getFullYear() === last.getFullYear()) {
      if (first.getMonth() === last.getMonth()) {
        return `${m1.charAt(0).toUpperCase() + m1.slice(1)} ${first.getDate()} - ${last.getDate()}, ${first.getFullYear()}`;
      }
      return `${m1} ${first.getDate()} - ${m2} ${last.getDate()}, ${first.getFullYear()}`;
    }
    return `${m1} ${first.getDate()}, ${first.getFullYear()} - ${m2} ${last.getDate()}, ${last.getFullYear()}`;
  }, [weekDays]);

  const miniCalendarDays = useMemo(() => {
    const year = miniMonth.getFullYear();
    const month = miniMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const iso = toIsoDate(d);
      const dayAppts = appointments.filter((a) => a.date === iso && !a.muted);
      return {
        iso,
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
        dots: dayAppts
          .slice(0, 3)
          .map((a) => resolveCaseClass(a, prospectMetaMap)),
      };
    });
  }, [miniMonth, appointments, prospectMetaMap]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      const meta = prospectMetaMap.get(a.clientName) || {
        stage: "Contactar prospecto",
        priority: "Media",
      };
      if (stageFilter !== "Todas" && meta.stage !== stageFilter) return false;
      if (priorityFilter !== "Todas" && meta.priority !== priorityFilter)
        return false;
      return true;
    });
  }, [appointments, stageFilter, priorityFilter, prospectMetaMap]);

  const dayTimelineAppointments = useMemo(() => {
    return filteredAppointments
      .filter((a) => a.date === selectedDate)
      .slice()
      .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  }, [filteredAppointments, selectedDate]);

  const hasActiveFilters =
    stageFilter !== "Todas" || priorityFilter !== "Todas";

  // ==========================================================================
  // 4. HANDLERS DE NAVEGACIÓN, COLISIONES Y MODALES
  // ==========================================================================
  const clearFilters = () => {
    setStageFilter("Todas");
    setPriorityFilter("Todas");
  };

  const shiftWeek = (deltaWeeks) => {
    const next = parseIsoDate(selectedDate);
    next.setDate(next.getDate() + deltaWeeks * 7);
    const iso = toIsoDate(next);
    setSelectedDate(iso);
    setMiniMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  };

  const hasCollision = (targetDate, startTime, duration, excludeId = null) => {
    const newStart = timeToMinutes(startTime);
    const newEnd = newStart + Number(duration);
    return appointments
      .filter((a) => a.date === targetDate && !a.muted && a.id !== excludeId)
      .some((appt) => {
        const start = timeToMinutes(appt.time);
        const end = start + Number(appt.durationMin || SLOT_MINUTES);
        return newStart < end && newEnd > start;
      });
  };

  const openCreateModal = (targetIso = selectedDate, time = "10:00") => {
    setClientName(prospects[0]?.name || "");
    setApptDate(targetIso);
    setSlotTime(time);
    setDurationMin(30);
    setMeetingType("1ª Reunión");
    setTopic("");
    setCreateError("");
    setCreateOpen(true);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setCreateError("Seleccioná o ingresá un prospecto.");
      return;
    }
    if (hasCollision(apptDate, slotTime, durationMin)) {
      setCreateError("Ese horario se superpone con otro turno activo.");
      return;
    }
    const detail = topic.trim()
      ? `${meetingType} — ${topic.trim()}`
      : meetingType;
    onAddAppointment?.({
      id: String(Date.now()),
      date: apptDate,
      time: slotTime,
      durationMin: Number(durationMin),
      clientName: clientName.trim(),
      topic: detail,
      muted: false,
    });
    setSelectedDate(apptDate);
    setCreateOpen(false);
  };

  const openDetailModal = (appt) => {
    const parsed = parseTopic(appt.topic);
    setSelectedAppt(appt);
    setEditDate(appt.date);
    setEditTime(appt.time || "10:00");
    setEditDuration(Number(appt.durationMin || 30));
    setEditType(parsed.typeLabel);
    setEditNote(parsed.note);
    setDetailError("");
  };

  const handleSaveNoteAndType = (e) => {
    e.preventDefault();
    if (!selectedAppt) return;
    const detail = editNote.trim()
      ? `${editType} — ${editNote.trim()}`
      : editType;
    onUpdateAppointment?.(selectedAppt.id, {
      topic: detail,
      durationMin: Number(editDuration),
    });
    setSelectedAppt(null);
  };

  const handleRescheduleAndMute = () => {
    if (!selectedAppt) return;
    if (hasCollision(editDate, editTime, editDuration, selectedAppt.id)) {
      setDetailError("El nuevo horario se superpone con otro turno activo.");
      return;
    }
    const newId = String(Date.now());
    const detail = editNote.trim()
      ? `${editType} — ${editNote.trim()}`
      : editType;

    onAddAppointment?.({
      id: newId,
      date: editDate,
      time: editTime,
      durationMin: Number(editDuration),
      clientName: selectedAppt.clientName || selectedAppt.title,
      topic: detail,
      muted: false,
      rescheduledFromId: selectedAppt.id,
    });

    onUpdateAppointment?.(selectedAppt.id, {
      muted: true,
      rescheduledToId: newId,
    });

    setSelectedDate(editDate);
    setSelectedAppt(null);
  };

  const handleToggleMuteOnly = () => {
    if (!selectedAppt) return;
    onUpdateAppointment?.(selectedAppt.id, { muted: !selectedAppt.muted });
    setSelectedAppt(null);
  };

  const handleDeleteSelected = () => {
    if (!selectedAppt) return;
    onDeleteAppointment?.(selectedAppt.id);
    setSelectedAppt(null);
  };

  useEffect(() => {
    if (!createOpen && !selectedAppt) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setCreateOpen(false);
        setSelectedAppt(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [createOpen, selectedAppt]);

  const gridStartMinutes = 8 * 60;
  const gridEndMinutes = 20 * 60;
  const nowMinutes =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const showNowLine =
    nowMinutes >= gridStartMinutes && nowMinutes <= gridEndMinutes;
  const nowTopPx =
    ((nowMinutes - gridStartMinutes) / SLOT_MINUTES) * ROW_HEIGHT;

  const digitalClock = now.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const miniMonthTitle = useMemo(() => {
    const label = new Intl.DateTimeFormat("es-AR", {
      month: "long",
      year: "numeric",
    }).format(miniMonth);
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [miniMonth]);

  const selectedDayShort = useMemo(() => {
    return parseIsoDate(selectedDate).toLocaleDateString("es-AR", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }, [selectedDate]);

  const totalGridHeight = HOURS.length * ROW_HEIGHT * 2 + 16;

  return (
    <section className="mx-auto max-w-[1560px] space-y-4">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[292px_minmax(0,1fr)]">
        {/* ==================================================================
            5. SIDEBAR: RELOJ + MINI CALENDARIO + REUNIONES DEL DÍA
            ================================================================== */}
        <aside className="space-y-5">
          <div className="from-navy-header to-navy-pill rounded-2xl bg-gradient-to-br p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-sky-200 uppercase">
              <span>Hora local (AR)</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                En vivo
              </span>
            </div>
            <p className="crm-tabular mt-1.5 text-2xl font-bold tracking-tight">
              {digitalClock}
            </p>
            <p className="mt-0.5 text-xs text-sky-100/90">
              {now.toLocaleDateString("es-AR", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </p>
          </div>

          <div className="crm-surface rounded-2xl border p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-navy-ink text-sm font-bold">
                {miniMonthTitle}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setMiniMonth(
                      (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                    )
                  }
                  className="text-text-muted hover:bg-bg-main hover:text-navy-ink cursor-pointer rounded-lg px-2 py-1 text-xs font-bold"
                  aria-label="Mes anterior"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMiniMonth(
                      (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                    )
                  }
                  className="text-text-muted hover:bg-bg-main hover:text-navy-ink cursor-pointer rounded-lg px-2 py-1 text-xs font-bold"
                  aria-label="Mes siguiente"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
              {WEEKDAYS_ES.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="mt-1.5 grid grid-cols-7 gap-1 text-center text-xs">
              {miniCalendarDays.map((cell) => {
                const isSelected = cell.iso === selectedDate;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`relative flex h-8 cursor-pointer flex-col items-center justify-center rounded-lg transition ${
                      isSelected
                        ? "bg-accent font-bold text-white shadow-xs"
                        : cell.inMonth
                          ? "text-navy-ink hover:bg-sky-50"
                          : "text-slate-300"
                    }`}
                  >
                    <span className="crm-tabular leading-none">
                      {cell.dayNum}
                    </span>
                    {cell.dots.length > 0 && (
                      <span className="mt-0.5 flex items-center gap-0.5">
                        {cell.dots.map((caseClass, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected
                                ? "bg-white"
                                : `crm-case-dot ${caseClass}`
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{ height: `${DAY_CARD_HEIGHT}px` }}
            className="crm-surface flex flex-col overflow-hidden rounded-2xl border p-4 shadow-2xs"
          >
            <div className="mb-3.5 flex shrink-0 items-center justify-between gap-2">
              <div>
                <h3 className="text-navy-ink text-sm font-bold">
                  Reuniones del día
                </h3>
                <p className="text-text-muted text-[11px] capitalize">
                  {selectedDayShort}
                </p>
              </div>
              <span className="crm-tabular text-accent rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-bold">
                {dayTimelineAppointments.length}
              </span>
            </div>

            {dayTimelineAppointments.length === 0 ? (
              <div className="text-text-muted border-border flex flex-1 items-center justify-center rounded-xl border border-dashed px-3 text-center text-xs">
                Sin reuniones para este día.
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {dayTimelineAppointments.map((appt, idx) => {
                  const parsed = parseTopic(appt.topic);
                  const state = getDayItemState(appt, now);
                  const isLast = idx === dayTimelineAppointments.length - 1;
                  const caseClass = resolveCaseClass(appt, prospectMetaMap);

                  return (
                    <div
                      key={appt.id}
                      className="relative flex items-stretch gap-2.5"
                    >
                      <div className="relative flex w-6 shrink-0 flex-col items-center">
                        <div className="relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                          {state === "done" && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-500 bg-emerald-50 text-[10px] font-bold text-emerald-700">
                              ✓
                            </span>
                          )}
                          {state === "live" && (
                            <span className="border-accent flex h-5 w-5 items-center justify-center rounded-full border-2 bg-sky-50">
                              <span className="bg-accent h-2 w-2 rounded-full" />
                            </span>
                          )}
                          {state === "upcoming" && (
                            <span className="border-navy-ink/40 flex h-5 w-5 items-center justify-center rounded-full border bg-white">
                              <span className="bg-navy-ink/50 h-1.5 w-1.5 rounded-full" />
                            </span>
                          )}
                          {state === "muted" && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-[10px] text-slate-400">
                              —
                            </span>
                          )}
                        </div>
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="bg-border/90 my-0.5 w-[1.5px] flex-1"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openDetailModal(appt)}
                        className={`min-w-0 flex-1 cursor-pointer text-left ${
                          isLast ? "pb-0" : "pb-3.5"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 leading-5">
                          <span className="crm-tabular text-text-muted text-[11px] font-bold">
                            {appt.time}
                          </span>
                          <span className="crm-tabular text-text-muted text-[10px]">
                            {Number(appt.durationMin || 30)} min
                          </span>
                        </div>

                        <div
                          className={`crm-case-pill rounded-xl px-3 py-2 transition hover:brightness-98 ${
                            state === "muted" ? "case-muted opacity-70" : caseClass
                          }`}
                        >
                          <p
                            className={`truncate text-xs font-bold ${
                              state === "muted"
                                ? "text-slate-100 line-through"
                                : "text-white"
                            }`}
                          >
                            {appt.clientName || appt.title}
                          </p>
                          <p
                            className={`truncate text-[10px] ${
                              state === "muted"
                                ? "text-slate-200/80"
                                : "text-white/90"
                            }`}
                          >
                            {parsed.note || parsed.typeLabel}
                            {state === "muted" ? " · Mute" : ""}
                          </p>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* ==================================================================
            6. AGENDA SEMANAL (FILTROS, CABECERA Y GRILLA DE TURNOS)
            ================================================================== */}
        <div
          style={{ height: `${AGENDA_HEIGHT}px` }}
          className="crm-surface flex flex-col overflow-hidden rounded-2xl border shadow-2xs"
        >
          <div className="border-border bg-bg-card flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftWeek(-1)}
                  className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-sm font-bold"
                  aria-label="Semana anterior"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => shiftWeek(1)}
                  className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-sm font-bold"
                  aria-label="Semana siguiente"
                >
                  ›
                </button>
              </div>

              <h2 className="text-navy-ink text-lg font-bold">
                {weekHeaderLabel}
              </h2>

              <span className="crm-tabular border-border bg-bg-main text-text-muted rounded-full border px-3 py-1 text-xs font-semibold">
                Semana {getWeekNumber(selectedDate)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por etapa"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="crm-input bg-bg-main py-2 text-xs font-semibold"
              >
                <option value="Todas">Etapa: Todas</option>
                {ALL_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por prioridad"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="crm-input bg-bg-main py-2 text-xs font-semibold"
              >
                <option value="Todas">Prioridad: Todas</option>
                {PRIORITIES.map((prio) => (
                  <option key={prio} value={prio}>
                    {prio}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="border-border text-text-muted hover:text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold transition"
                >
                  Limpiar
                </button>
              )}

              <button
                type="button"
                onClick={() => openCreateModal(selectedDate, "10:00")}
                className="crm-btn-accent"
              >
                <CrmIcon name="plus" className="h-4 w-4" />
                Reservar
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto [scrollbar-width:thin]">
            <div className="min-w-[820px]">
              <div className="border-border bg-bg-main/95 sticky top-0 z-20 grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b backdrop-blur-xs">
                <div className="border-border/60 bg-bg-main sticky left-0 z-30 border-r" />
                {weekDays.map((d) => {
                  const active = d.iso === selectedDate;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={`border-border/60 flex cursor-pointer flex-col items-center border-r py-2.5 transition last:border-r-0 ${
                        active ? "bg-sky-50/90" : "hover:bg-bg-card"
                      }`}
                    >
                      <span
                        className={`text-[11px] font-bold uppercase ${
                          active ? "text-accent" : "text-text-muted"
                        }`}
                      >
                        {d.label}
                      </span>
                      <span
                        className={`crm-tabular mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                          d.isToday
                            ? "bg-navy-header text-white"
                            : active
                              ? "bg-accent text-white"
                              : "text-navy-ink"
                        }`}
                      >
                        {d.dayNum}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className="bg-bg-card relative grid grid-cols-[64px_repeat(7,minmax(0,1fr))]"
                style={{ height: `${totalGridHeight}px` }}
              >
                <div className="border-border/70 bg-bg-card sticky left-0 z-10 relative border-r">
                  {HOURS.map((h, idx) => {
                    const topPx = idx === 0 ? 4 : idx * ROW_HEIGHT * 2 - 8;
                    return (
                      <div
                        key={h}
                        style={{ top: `${topPx}px` }}
                        className="crm-tabular text-text-muted absolute right-2 text-[11px] leading-none font-semibold"
                      >
                        {String(h).padStart(2, "0")}:00
                      </div>
                    );
                  })}
                </div>

                {weekDays.map((d) => {
                  const dayItems = filteredAppointments.filter(
                    (a) => a.date === d.iso
                  );
                  const isSelectedDay = d.iso === selectedDate;

                  return (
                    <div
                      key={d.iso}
                      className={`border-border/50 relative border-r last:border-r-0 ${
                        isSelectedDay ? "bg-sky-50/25" : ""
                      }`}
                    >
                      {ALL_SLOTS.map((slot, idx) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => openCreateModal(d.iso, slot)}
                          style={{
                            top: `${idx * ROW_HEIGHT}px`,
                            height: `${ROW_HEIGHT}px`,
                          }}
                          className={`border-border/40 group absolute inset-x-0 w-full cursor-pointer border-b text-left transition hover:bg-sky-50/60 ${
                            idx % 2 === 1 ? "border-dashed" : ""
                          }`}
                          title={`Reservar ${d.iso} ${slot}`}
                        >
                          <span className="text-accent hidden px-2 text-[10px] font-bold group-hover:inline">
                            + {slot}
                          </span>
                        </button>
                      ))}

                      {d.isToday && showNowLine && (
                        <div
                          style={{ top: `${nowTopPx}px` }}
                          className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                        >
                          <span className="bg-priority-urgent -ml-1 h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white" />
                          <div className="bg-priority-urgent h-[2px] flex-1" />
                        </div>
                      )}

                      {dayItems.map((appt) => {
                        const startMin = timeToMinutes(appt.time);
                        const dur = Number(appt.durationMin || SLOT_MINUTES);
                        const top =
                          ((startMin - gridStartMinutes) / SLOT_MINUTES) *
                          ROW_HEIGHT;
                        const height = Math.max(
                          ROW_HEIGHT - 4,
                          (dur / SLOT_MINUTES) * ROW_HEIGHT - 4
                        );
                        const isMuted = Boolean(appt.muted);
                        const caseClass = resolveCaseClass(
                          appt,
                          prospectMetaMap
                        );
                        const parsed = parseTopic(appt.topic);

                        return (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={() => openDetailModal(appt)}
                            style={{
                              top: `${top + 2}px`,
                              height: `${height}px`,
                            }}
                            className={`crm-case-card ${
                              isMuted ? "case-muted opacity-70" : caseClass
                            } absolute inset-x-1 z-10 flex cursor-pointer flex-col justify-center overflow-hidden rounded-xl px-2.5 py-1 text-left transition hover:brightness-98`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`truncate text-xs font-bold ${
                                  isMuted ? "line-through" : ""
                                }`}
                              >
                                {appt.clientName || appt.title}
                              </span>
                              <span className="crm-tabular shrink-0 text-[10px] font-bold opacity-80">
                                {appt.time}
                              </span>
                            </div>
                            {height >= 42 && (
                              <span className="truncate text-[10px] font-medium opacity-85">
                                {parsed.note || parsed.typeLabel}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          7. MODAL: NUEVA RESERVA
          ==================================================================== */}
      {createOpen && (
        <div
          onMouseDown={(e) => {
            createBackdropRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (createBackdropRef.current && e.target === e.currentTarget) {
              setCreateOpen(false);
            }
            createBackdropRef.current = false;
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex items-center justify-between px-5 py-4 text-white">
              <div>
                <h2 className="text-base font-bold text-white">
                  Reservar reunión
                </h2>
                <p className="text-xs text-sky-200">
                  Asigná prospecto, fecha, horario y tipo de encuentro.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Cerrar modal"
                className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <CrmIcon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div>
                <label className="crm-label-micro mb-1 block">
                  Prospecto / Cliente
                </label>
                <input
                  list="crm-agenda-prospects"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Nombre del cliente..."
                  className="crm-input bg-bg-main w-full text-sm"
                />
                <datalist id="crm-agenda-prospects">
                  {prospects.map((p) => (
                    <option key={p.id || p.name} value={p.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="crm-label-micro mb-1 block">Fecha</label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="crm-input crm-tabular bg-bg-main w-full text-xs"
                  />
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Hora</label>
                  <select
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="crm-input crm-tabular bg-bg-main w-full text-xs"
                  >
                    {ALL_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">
                    Duración
                  </label>
                  <select
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="crm-input crm-tabular bg-bg-main w-full text-xs"
                  >
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="crm-label-micro mb-1 block">
                  Tipo de reunión
                </label>
                <select
                  value={meetingType}
                  onChange={(e) => setMeetingType(e.target.value)}
                  className="crm-input bg-bg-main w-full text-xs font-semibold"
                >
                  {MEETING_TYPES.map((t) => (
                    <option key={t.label} value={t.label}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="crm-label-micro mb-1 block">
                  Nota / tema
                </label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ej. Revisión de cartera o firma..."
                  className="crm-input bg-bg-main w-full text-sm"
                />
              </div>

              {createError && (
                <div className="crm-case-card case-urgent rounded-xl px-3.5 py-2 text-xs font-semibold">
                  {createError}
                </div>
              )}

              <div className="border-border flex items-center justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button type="submit" className="crm-btn-accent px-4 py-2 text-xs">
                  Confirmar reserva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          8. MODAL: DETALLE / REAGENDAR / MUTE
          ==================================================================== */}
      {selectedAppt && (
        <div
          onMouseDown={(e) => {
            detailBackdropRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (detailBackdropRef.current && e.target === e.currentTarget) {
              setSelectedAppt(null);
            }
            detailBackdropRef.current = false;
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex items-center justify-between px-5 py-4 text-white">
              <div>
                <h2 className="text-base font-bold text-white">
                  {selectedAppt.clientName || selectedAppt.title}
                </h2>
                <p className="crm-tabular text-xs text-sky-200">
                  {selectedAppt.date} • {selectedAppt.time} (
                  {Number(selectedAppt.durationMin || 30)} min)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                aria-label="Cerrar modal"
                className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <CrmIcon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNoteAndType} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="crm-label-micro mb-1 block">
                    Tipo de reunión
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs font-semibold"
                  >
                    {MEETING_TYPES.map((t) => (
                      <option key={t.label} value={t.label}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">
                    Duración
                  </label>
                  <select
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="crm-input crm-tabular bg-bg-main w-full text-xs"
                  >
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="crm-label-micro mb-1 block">
                  Nota / resumen
                </label>
                <input
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="crm-input bg-bg-main w-full text-sm"
                />
              </div>

              <div className="border-border bg-bg-main space-y-3 rounded-xl border p-3.5">
                <p className="crm-label-micro text-navy-ink">
                  Reagendar (crea nuevo turno y mutea este)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="crm-input crm-tabular bg-bg-card text-xs"
                  />
                  <select
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="crm-input crm-tabular bg-bg-card text-xs"
                  >
                    {ALL_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleRescheduleAndMute}
                  className="border-border bg-bg-card text-navy-ink hover:bg-sky-50 w-full cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition"
                >
                  Reagendar y mutear turno actual
                </button>
              </div>

              {detailError && (
                <div className="crm-case-card case-urgent rounded-xl px-3.5 py-2 text-xs font-semibold">
                  {detailError}
                </div>
              )}

              <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMuteOnly}
                    className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold"
                  >
                    {selectedAppt.muted ? "Desmutear" : "Mutear"}
                  </button>
                  {onDeleteAppointment && (
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="cursor-pointer rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      Eliminar
                    </button>
                  )}
                </div>

                <button type="submit" className="crm-btn-accent px-4 py-2 text-xs">
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
