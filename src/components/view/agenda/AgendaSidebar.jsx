import {
  DAY_CARD_HEIGHT,
  WEEKDAYS_ES,
  getDayItemState,
  parseTopic,
  resolveCaseClass,
} from "./agendaHelpers";

export function AgendaSidebar({
  now,
  todayIso,
  selectedDate,
  onSelectDate,
  miniMonth,
  onChangeMiniMonth,
  miniMonthTitle,
  miniCalendarDays,
  selectedDayShort,
  dayTimelineAppointments,
  prospectMetaMap,
  onOpenDetailModal,
}) {
  const digitalClock = now.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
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
          <h3 className="text-navy-ink text-sm font-bold">{miniMonthTitle}</h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                onChangeMiniMonth(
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
                onChangeMiniMonth(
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
                onClick={() => onSelectDate(cell.iso)}
                className={`relative flex h-8 cursor-pointer flex-col items-center justify-center rounded-lg transition ${
                  isSelected
                    ? "bg-accent font-bold text-white shadow-xs"
                    : cell.inMonth
                      ? "text-navy-ink hover:bg-sky-50"
                      : "text-slate-300"
                }`}
              >
                <span className="crm-tabular leading-none">{cell.dayNum}</span>
                {cell.dots.length > 0 && (
                  <span className="mt-0.5 flex items-center gap-0.5">
                    {cell.dots.map((caseClass, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected ? "bg-white" : `crm-case-dot ${caseClass}`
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
              const state = getDayItemState(appt, now, todayIso);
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
                    onClick={() => onOpenDetailModal(appt)}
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
                      className={`crm-case-pill rounded-xl px-3 py-2 transition hover:brightness-95 ${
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
  );
}
