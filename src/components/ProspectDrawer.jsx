import { useEffect, useState } from "react";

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

const PRIORITY_BADGE = {
  Urgente: "bg-red-600 text-white",
  Alta: "bg-[#0f1c2e] text-white",
  Media: "bg-sky-700 text-white",
  Baja: "bg-slate-600 text-white",
};

export function ProspectDrawer({
  prospect,
  onClose,
  onSave,
  onArchive,
  onDelete,
  onOpenSchedule,
}) {
  const [tab, setTab] = useState("plan");
  const [stage, setStage] = useState("Contactar prospecto");
  const [priority, setPriority] = useState("Media");
  const [statusLabel, setStatusLabel] = useState("Activo");
  const [dniCuil, setDniCuil] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [planTitle, setPlanTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [notes, setNotes] = useState("");
  const [steps, setSteps] = useState([]);
  const [newStep, setNewStep] = useState("");
  const [policies, setPolicies] = useState([]);
  const [editingFicha, setEditingFicha] = useState(false);

  // Vínculo y datos personales
  const [family, setFamily] = useState("");
  const [kidsBday, setKidsBday] = useState("");
  const [anniversary, setAnniversary] = useState("");
  const [pets, setPets] = useState("");
  const [interests, setInterests] = useState("");

  useEffect(() => {
    if (!prospect) return;
    setTab("plan");
    setEditingFicha(false);
    setStage(prospect.stage || "Contactar prospecto");
    setPriority(prospect.priority || "Media");
    setStatusLabel(prospect.archived ? "Archivado" : "Activo");
    setDniCuil(prospect.dniCuil || "20-34112233-4");
    setPhone(prospect.phone || "+5491162043319");
    setEmail(prospect.email || "");
    setCompany(prospect.company || "");
    setPlanTitle(prospect.planTitle || "Seguimiento de Propuesta");
    setObjective(prospect.objective || "Protección familiar y ahorro");
    setNotes(prospect.notes || "");
    setSteps(
      prospect.steps?.length
        ? prospect.steps
        : [
            { id: "st-1", text: "Enviar propuesta", done: true },
            { id: "st-2", text: "Seguimiento a las 48 hs", done: false },
          ]
    );
    setPolicies(
      prospect.policies?.length
        ? prospect.policies
        : prospect.policiesCount
        ? [
            {
              id: "pol-1",
              carrier: "BMI",
              code: "BMI-209",
              premiumUsd: 310,
              expiresAt: "2027-01-12",
            },
          ]
        : []
    );
    setFamily(prospect.social?.family || "");
    setKidsBday(prospect.social?.kidsBday || "");
    setAnniversary(prospect.social?.anniversary || "");
    setPets(prospect.social?.pets || "");
    setInterests(prospect.social?.interests || "");
  }, [prospect]);

  if (!prospect) return null;

  const doneCount = steps.filter((s) => s.done).length;
  const progressPct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const totalPremium = policies.reduce((acc, pol) => acc + (pol.premiumUsd || 0), 0);

  const cleanPhone = (phone || "").replace(/[^\d+]/g, "");
  const waHref = cleanPhone ? `https://wa.me/${cleanPhone.replace(/^\+/, "")}` : "#";
  const telHref = cleanPhone ? `tel:${cleanPhone}` : "#";
  const mailHref = email ? `mailto:${email}` : "#";

  const handleAddPolicyQuick = () => {
    const carrier = window.prompt("Aseguradora / Cobertura (ej: BMI, MetLife):");
    if (!carrier?.trim()) return;
    const code = window.prompt("Número o código de póliza (ej: BMI-310):") || "POL-NEW";
    const expiresAt = window.prompt("Vencimiento (YYYY-MM-DD):") || "2027-06-30";
    const premiumUsd = Number(window.prompt("Prima USD (ej: 250):") || 0);

    setPolicies((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        carrier: carrier.trim(),
        code: code.trim(),
        premiumUsd: Number.isNaN(premiumUsd) ? 0 : premiumUsd,
        expiresAt: expiresAt.trim(),
      },
    ]);
  };

  const handleSave = () => {
    onSave({
      ...prospect,
      company,
      email,
      phone,
      dniCuil,
      stage,
      priority,
      planTitle,
      objective,
      notes,
      steps,
      policies,
      policiesCount: policies.length,
      social: { family, kidsBday, anniversary, pets, interests },
    });
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[1px]"
    >
      <div className="flex h-full w-full max-w-[660px] flex-col overflow-hidden bg-white shadow-2xl">
        {/* Header oscuro con badges */}
        <div className="flex items-center justify-between bg-[#0f1c2e] px-6 py-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                PRIORITY_BADGE[priority] || PRIORITY_BADGE.Media
              }`}
            >
              {priority}
            </span>
            <span className="rounded-full border border-sky-400/40 bg-[#1e3a5f] px-3 py-1 text-xs font-semibold text-sky-100">
              {stage}
            </span>
            <span className="rounded-full border border-emerald-400/40 bg-emerald-950/80 px-3 py-1 text-xs font-semibold text-emerald-300">
              {statusLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar ficha"
          >
            ✕
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex gap-6 border-b border-slate-200 bg-white px-6">
          <button
            type="button"
            onClick={() => setTab("plan")}
            className={`cursor-pointer border-b-2 py-3 text-xs font-bold transition ${
              tab === "plan"
                ? "border-[#0082c8] text-[#0082c8]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            Plan & Coberturas
          </button>
          <button
            type="button"
            onClick={() => setTab("social")}
            className={`cursor-pointer border-b-2 py-3 text-xs font-bold transition ${
              tab === "social"
                ? "border-[#0082c8] text-[#0082c8]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            Vínculo y Datos Personales
          </button>
        </div>

        {/* Cuerpo scrollable */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#f8fafc] p-5">
          {tab === "plan" ? (
            <>
              {/* Tarjeta de identidad y acciones rápidas */}
              <div className="space-y-3 rounded-2xl border border-sky-200/80 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/70 px-3.5 py-1.5 text-xs font-semibold text-[#0082c8] hover:bg-sky-100"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Tel
                  </a>
                  <a
                    href={mailHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Mail
                  </a>
                  <button
                    type="button"
                    onClick={() => setEditingFicha((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {editingFicha ? "Cerrar ficha" : "Editar ficha"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSchedule?.(prospect)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0082c8] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#006da8]"
                  >
                    Agendar
                  </button>
                </div>

                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#0f1c2e]">
                    {prospect.name}
                  </h2>
                  {!editingFicha ? (
                    <div className="mt-1 space-y-0.5 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">{company || "Sin empresa"}</p>
                      <p className="text-slate-500">DNI / CUIL: {dniCuil}</p>
                      <p className="font-medium text-[#0082c8]">
                        {email} {email && phone ? "•" : ""} {phone}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Familia / Empresa / Rubro"
                        className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs"
                      />
                      <input
                        value={dniCuil}
                        onChange={(e) => setDniCuil(e.target.value)}
                        placeholder="DNI / CUIL"
                        className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs"
                      />
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Correo electrónico"
                        className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs"
                      />
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Teléfono"
                        className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Seguros y Coberturas Contratadas */}
              <div className="space-y-3 rounded-2xl border border-sky-200/80 bg-white p-5 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold tracking-wider text-[#0f1c2e] uppercase">
                      Seguros y Coberturas Contratadas
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {policies.length} póliza(s) • Prima total: ${totalPremium.toLocaleString("en-US")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPolicyQuick}
                    className="cursor-pointer rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-bold text-[#0082c8] hover:bg-sky-100"
                  >
                    + Gestionar pólizas
                  </button>
                </div>

                {policies.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-xs text-slate-400">
                    Sin pólizas cargadas todavía.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {policies.map((pol) => (
                      <div
                        key={pol.id}
                        className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/40 px-4 py-3 text-xs"
                      >
                        <div>
                          <strong className="text-[#0f1c2e]">{pol.carrier}</strong>{" "}
                          <span className="font-semibold text-[#0082c8]">({pol.code})</span>
                        </div>
                        <span className="font-bold text-[#0082c8]">
                          Vence {pol.expiresAt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Etapa y Prioridad */}
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    Etapa
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0f1c2e]"
                  >
                    {ALL_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    Prioridad
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0f1c2e]"
                  >
                    {PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {pr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Plan Personalizado del Prospecto */}
              <div className="space-y-4 rounded-2xl border border-sky-200/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0082c8] text-sm font-bold text-white">
                    ✓
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0f1c2e]">
                      Plan Personalizado del Prospecto
                    </h3>
                    <p className="text-xs font-medium text-[#0082c8]">
                      Adaptado automáticamente según la etapa actual
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0f1c2e]">
                    Título del Plan
                  </label>
                  <input
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    className="w-full rounded-xl border border-sky-100 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0f1c2e]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0f1c2e]">
                    Objetivo Financiero
                  </label>
                  <textarea
                    rows={2}
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className="w-full rounded-xl border border-sky-100 bg-white px-3.5 py-2.5 text-sm text-slate-700"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#0f1c2e]">Estrategia / Pasos del Plan</span>
                    <span className="text-[#0082c8]">
                      {doneCount}/{steps.length} completados ({progressPct}%)
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#0082c8] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="space-y-2">
                    {steps.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-xl border border-sky-100 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={s.done}
                            onChange={() =>
                              setSteps((prev) =>
                                prev.map((item) =>
                                  item.id === s.id ? { ...item, done: !item.done } : item
                                )
                              )
                            }
                            className="h-4 w-4 rounded accent-[#0082c8]"
                          />
                          <span
                            className={
                              s.done
                                ? "font-medium text-slate-400 line-through"
                                : "font-semibold text-[#0082c8]"
                            }
                          >
                            {s.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setSteps((prev) => prev.filter((item) => item.id !== s.id))
                          }
                          className="cursor-pointer px-1.5 text-slate-400 hover:text-red-600"
                          title="Quitar paso"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <input
                      value={newStep}
                      onChange={(e) => setNewStep(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newStep.trim()) {
                          e.preventDefault();
                          setSteps((prev) => [
                            ...prev,
                            { id: String(Date.now()), text: newStep.trim(), done: false },
                          ]);
                          setNewStep("");
                        }
                      }}
                      placeholder="Agregar nuevo paso al plan..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newStep.trim()) return;
                        setSteps((prev) => [
                          ...prev,
                          { id: String(Date.now()), text: newStep.trim(), done: false },
                        ]);
                        setNewStep("");
                      }}
                      className="cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2 text-xs font-bold text-white hover:bg-[#006da8]"
                    >
                      + Agregar
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0f1c2e]">
                    Notas Internas
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Notas de seguimiento..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0f1c2e]">Vínculo y Fidelización</h3>
                <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-[#0082c8]">
                  Campo cifrado (sim)
                </span>
              </div>
              <input
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                placeholder="Composición familiar"
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={kidsBday}
                  onChange={(e) => setKidsBday(e.target.value)}
                  placeholder="Cumpleaños hijos (MM-DD)"
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-sm"
                />
                <input
                  value={anniversary}
                  onChange={(e) => setAnniversary(e.target.value)}
                  placeholder="Aniversario (MM-DD)"
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-sm"
                />
              </div>
              <input
                value={pets}
                onChange={(e) => setPets(e.target.value)}
                placeholder="Mascotas"
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="Gustos, hobbies e intereses"
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-sm"
              />
            </div>
          )}
        </div>

        {/* Footer fijo */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onArchive?.(prospect.id)}
              className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              Mover a Historial
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(prospect.id)}
              className="cursor-pointer rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              Eliminar
            </button>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="cursor-pointer rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
          >
            Guardar Cambios
          </button>
        </div>
      </div>
    </div>
  );
}
