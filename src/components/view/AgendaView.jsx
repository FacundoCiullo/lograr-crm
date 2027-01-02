import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "../ui/CrmIcon";
import {
  AGENDA_HEIGHT,
  ALL_SLOTS,
  ALL_STAGES,
  GRID_END_MINUTES,
  GRID_START_MINUTES,
  HOURS,
  PRIORITIES,
  ROW_HEIGHT,
  SLOT_MINUTES,
  WEEKDAYS_ES,
  getMondayOfWeek,
  getWeekNumber,
  parseIsoDate,
  parseTopic,
  resolveCaseClass,
  timeToMinutes,
  toIsoDate,
} from "./agenda/agendaHelpers";
import { AgendaSidebar } from "./agenda/AgendaSidebar";
import { AgendaModals } from "./agenda/AgendaModals";

export function AgendaView({
  appointments = [],
  prospects = [],
  initialDate = "2027-01-01",
  focusClientName = "",
  modalRequest = null,
  onConsumeModalRequest,
  onOpenProspect,
  onAddAppointment,
  onUpdateAppointment,
  onDeleteAppointment,
}) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [miniMonth, setMiniMonth] = useState(() => {
    const d = parseIsoDate(initialDate);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [stageFilter, setStageFilter] = useState("Todas");
  const [priorityFilter, setPriorityFilter] = useState("Todas");

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [createOpen, setCreateOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [apptDate, setApptDate] = useState(initialDate);
  const [slotTime, setSlotTime] = useState("10:00");
  const [durationMin, setDurationMin] = useState(30);
  const [meetingType, setMeetingType] = useState("1ª Reunión");
  const [topic, setTopic] = useState("");
  const [sourceAlertId, setSourceAlertId] = useState(null);
  const [createError, setCreateError] = useState("");

  const [selectedAppt, setSelectedAppt] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:00");
  const [editDuration, setEditDuration] = useState(30);
  const [editType, setEditType] = useState("1ª Reunión");
  const [editNote, setEditNote] = useState("");
  const [detailError, setDetailError] = useState("");

  const createBackdropRef = useRef(false);
  const detailBackdropRef = useRef(false);
  const lastHandledRequestIdRef = useRef(null);

  useEffect(() => {
    if (!initialDate) return;
    setSelectedDate(initialDate);
    const d = parseIsoDate(initialDate);
    setMiniMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  }, [initialDate]);

  useEffect(() => {
    if (!modalRequest?.requestId) return;
    if (lastHandledRequestIdRef.current === modalRequest.requestId) return;
    lastHandledRequestIdRef.current = modalRequest.requestId;

    const targetIso = modalRequest.date || initialDate || selectedDate;
    setSelectedDate(targetIso);
    const parsedDate = parseIsoDate(targetIso);
    setMiniMonth(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1));

    setClientName(
      modalRequest.clientName || focusClientName || prospects[0]?.name || ""
    );
    setApptDate(targetIso);
    setSlotTime("10:00");
    setDurationMin(30);
    setMeetingType("1ª Reunión");
    setTopic("");
    setSourceAlertId(modalRequest.sourceAlertId || null);
    setCreateError("");
    setCreateOpen(true);

    onConsumeModalRequest?.();
  }, [
    modalRequest,
    initialDate,
    selectedDate,
    focusClientName,
    prospects,
    onConsumeModalRequest,
  ]);

  const todayIso = useMemo(
    () => toIsoDate(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );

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
      const iso = toIsoDate(d);
      return {
        iso,
        dayNum: d.getDate(),
        label: WEEKDAYS_ES[i],
        isToday: iso === todayIso,
      };
    });
  }, [selectedDate, todayIso]);

  const weekHasToday = useMemo(
    () => weekDays.some((d) => d.isToday),
    [weekDays]
  );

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
    setClientName(focusClientName || prospects[0]?.name || "");
    setApptDate(targetIso);
    setSlotTime(time);
    setDurationMin(30);
    setMeetingType("1ª Reunión");
    setTopic("");
    setSourceAlertId(null);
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
      sourceAlertId: sourceAlertId || null,
    });
    setSourceAlertId(null);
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

  const nowMinutes =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const showNowLine =
    weekHasToday &&
    nowMinutes >= GRID_START_MINUTES &&
    nowMinutes <= GRID_END_MINUTES;
  const nowTopPx =
    ((nowMinutes - GRID_START_MINUTES) / SLOT_MINUTES) * ROW_HEIGHT;

  const nowLabel = useMemo(
    () =>
      now.toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getHours(), now.getMinutes()]
  );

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
        <AgendaSidebar
          now={now}
          todayIso={todayIso}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          miniMonth={miniMonth}
          onChangeMiniMonth={setMiniMonth}
          miniMonthTitle={miniMonthTitle}
          miniCalendarDays={miniCalendarDays}
          selectedDayShort={selectedDayShort}
          dayTimelineAppointments={dayTimelineAppointments}
          prospectMetaMap={prospectMetaMap}
          onOpenDetailModal={openDetailModal}
        />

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
                  onClick={() => {
                    setSelectedDate(todayIso);
                    const d = parseIsoDate(todayIso);
                    setMiniMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                  }}
                  className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-bold"
                >
                  Hoy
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
                <div className="border-border/70 bg-bg-card sticky left-0 z-10 border-r">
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

                  {showNowLine && (
                    <div
                      style={{ top: `${nowTopPx - 9}px` }}
                      className="pointer-events-none sticky left-0 z-30 flex justify-end pr-1"
                    >
                      <span className="crm-tabular rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none font-bold text-white shadow-xs">
                        {nowLabel}
                      </span>
                    </div>
                  )}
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
                          className={`border-border/40 group absolute inset-x-0 w-full cursor-pointer border-b text-left transition hover:bg-sky-50/70 ${
                            idx % 2 === 1 ? "border-dashed" : ""
                          }`}
                          aria-label={`Reservar ${d.iso} ${slot}`}
                        />
                      ))}

                      {d.isToday && showNowLine && (
                        <div
                          style={{ top: `${nowTopPx}px` }}
                          className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                        >
                          <span className="-ml-1.5 h-3 w-3 rounded-full bg-rose-500 ring-2 ring-white" />
                          <span className="h-[2px] flex-1 bg-rose-500" />
                        </div>
                      )}

                      {dayItems.map((appt) => {
                        const startMin = timeToMinutes(appt.time);
                        const topPx =
                          ((startMin - GRID_START_MINUTES) / SLOT_MINUTES) *
                          ROW_HEIGHT;
                        const heightPx = Math.max(
                          28,
                          (Number(appt.durationMin || SLOT_MINUTES) /
                            SLOT_MINUTES) *
                            ROW_HEIGHT -
                            4
                        );
                        const parsed = parseTopic(appt.topic);
                        const caseClass = resolveCaseClass(
                          appt,
                          prospectMetaMap
                        );

                        return (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetailModal(appt);
                            }}
                            style={{
                              top: `${topPx + 2}px`,
                              height: `${heightPx}px`,
                            }}
                            className={`crm-case-pill absolute inset-x-1 z-10 cursor-pointer overflow-hidden rounded-xl px-2.5 py-1.5 text-left shadow-xs transition hover:brightness-95 ${
                              appt.muted ? "case-muted opacity-65" : caseClass
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-white/95">
                              <span className="crm-tabular">{appt.time}</span>
                              <span className="crm-tabular">
                                {Number(appt.durationMin || 30)}m
                              </span>
                            </div>
                            <p
                              className={`truncate text-xs font-bold ${
                                appt.muted
                                  ? "text-slate-100 line-through"
                                  : "text-white"
                              }`}
                            >
                              {appt.clientName || appt.title}
                            </p>
                            {heightPx >= 46 && (
                              <p className="truncate text-[10px] text-white/90">
                                {parsed.note || parsed.typeLabel}
                              </p>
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

      <AgendaModals
        prospects={prospects}
        onOpenProspect={onOpenProspect}
        createState={{
          createOpen,
          setCreateOpen,
          createBackdropRef,
          clientName,
          setClientName,
          apptDate,
          setApptDate,
          slotTime,
          setSlotTime,
          durationMin,
          setDurationMin,
          meetingType,
          setMeetingType,
          topic,
          setTopic,
          createError,
          handleCreate,
        }}
        detailState={{
          selectedAppt,
          setSelectedAppt,
          detailBackdropRef,
          editDate,
          setEditDate,
          editTime,
          setEditTime,
          editDuration,
          setEditDuration,
          editType,
          setEditType,
          editNote,
          setEditNote,
          detailError,
          handleSaveNoteAndType,
          handleRescheduleAndMute,
          handleToggleMuteOnly,
          handleDeleteSelected,
        }}
      />
    </section>
  );
}
