import { CrmIcon } from "../../ui/CrmIcon";
import { ALL_SLOTS, MEETING_TYPES } from "./agendaHelpers";

export function AgendaModals({
  prospects,
  onOpenProspect,
  createState,
  detailState,
}) {
  const {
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
  } = createState;

  const {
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
  } = detailState;

  return (
    <>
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
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex items-center justify-between px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold text-white">Reservar reunión</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Cerrar modal"
                className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <CrmIcon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5 p-5 text-xs">
              <div>
                <label className="crm-label-micro mb-1 block">
                  Cliente / Prospecto
                </label>
                <input
                  type="text"
                  required
                  list="agenda-prospects-list"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Nombre del prospecto..."
                  className="crm-input bg-bg-main w-full text-xs"
                />
                <datalist id="agenda-prospects-list">
                  {prospects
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
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  />
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Hora</label>
                  <select
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  >
                    {ALL_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Duración</label>
                  <select
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="crm-input bg-bg-main w-full text-xs"
                  >
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="crm-label-micro mb-1 block">Tipo</label>
                  <select
                    value={meetingType}
                    onChange={(e) => setMeetingType(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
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
                    Detalle / Nota
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Ej. Revisión de póliza..."
                    className="crm-input bg-bg-main w-full text-xs"
                  />
                </div>
              </div>

              {createError && (
                <p className="crm-case-card case-urgent rounded-xl px-3 py-2 text-xs font-semibold">
                  {createError}
                </p>
              )}

              <div className="border-border flex items-center justify-between gap-2 border-t pt-3.5">
                {clientName.trim() && onOpenProspect ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = clientName.trim();
                      setCreateOpen(false);
                      onOpenProspect({ clientName: target });
                    }}
                    className="border-accent text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold"
                  >
                    <CrmIcon name="user" className="h-3.5 w-3.5" />
                    Ver cliente
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="border-border text-text-muted hover:bg-bg-main cursor-pointer rounded-xl border px-3.5 py-1.5 font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="crm-btn-accent cursor-pointer rounded-xl px-4 py-1.5 font-semibold"
                  >
                    Guardar turno
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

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
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex items-center justify-between px-5 py-3.5 text-white">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-white">
                  {selectedAppt.clientName || selectedAppt.title || "Reunión"}
                </h3>
                <p className="text-[11px] text-sky-200">
                  {selectedAppt.date} · {selectedAppt.time}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                aria-label="Cerrar detalle"
                className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <CrmIcon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveNoteAndType}
              className="space-y-3.5 p-5 text-xs"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="crm-label-micro mb-1 block">Fecha</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  />
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Hora</label>
                  <select
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  >
                    {ALL_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Duración</label>
                  <select
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="crm-input bg-bg-main w-full text-xs"
                  >
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="crm-label-micro mb-1 block">Tipo</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  >
                    {MEETING_TYPES.map((t) => (
                      <option key={t.label} value={t.label}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="crm-label-micro mb-1 block">Nota</label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="crm-input bg-bg-main w-full text-xs"
                  />
                </div>
              </div>

              {detailError && (
                <p className="crm-case-card case-urgent rounded-xl px-3 py-2 text-xs font-semibold">
                  {detailError}
                </p>
              )}

              <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {onOpenProspect && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedAppt;
                        setSelectedAppt(null);
                        onOpenProspect({
                          prospectId: target.prospectId || null,
                          clientName: target.clientName || target.title || "",
                        });
                      }}
                      className="border-accent text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold"
                    >
                      <CrmIcon name="user" className="h-3.5 w-3.5" />
                      Ver cliente
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleMuteOnly}
                    className="border-border text-text-muted hover:bg-bg-main cursor-pointer rounded-xl border px-2.5 py-1.5 font-semibold"
                  >
                    {selectedAppt.muted ? "Reactivar" : "Silenciar"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="cursor-pointer rounded-xl border border-red-200 px-2.5 py-1.5 font-semibold text-red-600 hover:bg-red-50"
                  >
                    Eliminar
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRescheduleAndMute}
                    className="border-border text-navy-ink hover:bg-bg-main cursor-pointer rounded-xl border px-3 py-1.5 font-semibold"
                  >
                    Reagendar
                  </button>
                  <button
                    type="submit"
                    className="crm-btn-accent cursor-pointer rounded-xl px-3.5 py-1.5 font-semibold"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
