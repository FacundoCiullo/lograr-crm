import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "./CrmIcon";

// ============================================================================
// 1. CONSTANTES Y TOKENS DE ESTILO
// ============================================================================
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
  Urgente: "crm-case-pill case-urgent",
  Alta: "bg-white/15 text-white ring-1 ring-white/25",
  Media: "crm-case-card case-normal",
  Baja: "crm-case-card case-muted",
};

const FOLDER_TABS = [
  { id: "client", label: "Cliente", short: "CLI", icon: "user", dot: "crm-case-dot case-normal" },
  { id: "personal", label: "Personales", short: "PER", icon: "clock", dot: "crm-case-dot case-high" },
  { id: "plan", label: "Plan", short: "PLN", icon: "layers", dot: "crm-case-dot case-followup" },
  { id: "history", label: "Historial", short: "HIS", icon: "archive", dot: "crm-case-dot case-muted" },
];

// ============================================================================
// 2. HELPERS DE FORMATO Y VENCIMIENTOS
// ============================================================================
function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

function formatDateTime(value) {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CL";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

function getPolicyAmountArs(pol) {
  return Number(pol?.premiumArs ?? 0) || 0;
}

function getPolicyExpiryBadge(expiresAt) {
  if (!expiresAt) {
    return { label: "Sin vencimiento", caseClass: "case-muted" };
  }
  const iso = String(expiresAt).slice(0, 10);
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { label: iso, caseClass: "case-muted" };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed - today) / 86400000);

  if (diffDays < 0) {
    return {
      label: `Vencida (${Math.abs(diffDays)}d)`,
      caseClass: "case-urgent",
    };
  }
  if (diffDays <= 30) {
    return {
      label: `Vence en ${diffDays}d`,
      caseClass: "case-high",
    };
  }
  return {
    label: `Vigente (${diffDays}d)`,
    caseClass: "case-success",
  };
}

function addOneMonthIso(isoDate) {
  const raw = isoDate ? String(isoDate).slice(0, 10) : "";
  const [y, m, d] = raw.split("-").map(Number);
  const base = y && m && d ? new Date(y, m - 1, d) : new Date();
  if (Number.isNaN(base.getTime())) return "";

  const targetMonth = base.getMonth() + 1;
  const targetYear = base.getFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(
    targetYear,
    normalizedMonth + 1,
    0
  ).getDate();
  const clampedDay = Math.min(base.getDate(), lastDayOfTargetMonth);

  const renewed = new Date(targetYear, normalizedMonth, clampedDay);
  const ry = renewed.getFullYear();
  const rm = String(renewed.getMonth() + 1).padStart(2, "0");
  const rd = String(renewed.getDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

export function ProspectDrawer({
  prospect,
  hasOpenOverlay = false,
  onClose,
  onSave,
  onUpdatePolicy,
  onArchive,
  onOpenEditModal,
  onOpenPolicyModal,
  onOpenSchedule,
}) {
  // ==========================================================================
  // 3. ESTADO, SINCRONIZACIÓN Y EFECTOS
  // ==========================================================================
  const [tab, setTab] = useState("client");
  const [stage, setStage] = useState("Contactar prospecto");
  const [priority, setPriority] = useState("Media");
  const [planTitle, setPlanTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [notes, setNotes] = useState("");
  const [steps, setSteps] = useState([]);
  const [newStep, setNewStep] = useState("");
  const [copiedField, setCopiedField] = useState("");
  const [policiesState, setPoliciesState] = useState([]);
  const [isDirty, setIsDirty] = useState(false);

  const [editingPolicyId, setEditingPolicyId] = useState(null);
  const [policyDraft, setPolicyDraft] = useState({
    premiumArs: "",
    startDate: "",
    expiresAt: "",
  });

  const [stageHistory, setStageHistory] = useState([]);
  const [meetingsDone, setMeetingsDone] = useState([]);

  const [social, setSocial] = useState({
    instagram: "",
    linkedin: "",
    facebook: "",
    website: "",
    familyNotes: "",
    birthDate: "",
    pet: "",
  });

  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (!prospect) return;
    setTab("client");
    setStage(prospect.stage || "Contactar prospecto");
    setPriority(prospect.priority || "Media");
    setPlanTitle(prospect.planTitle || "Cobertura Base");
    setObjective(prospect.objective || "Respaldo integral");
    setNotes(prospect.notes || "");
    setSteps(Array.isArray(prospect.steps) ? prospect.steps : []);
    setPoliciesState(Array.isArray(prospect.policies) ? prospect.policies : []);
    setEditingPolicyId(null);
    setPolicyDraft({ premiumArs: "", startDate: "", expiresAt: "" });
    setCopiedField("");
    setIsDirty(false);

    const initialHistory = Array.isArray(prospect.stageHistory)
      ? prospect.stageHistory
      : prospect.stage
        ? [
            {
              id: "init-stage",
              from: null,
              to: prospect.stage,
              at: prospect.createdAt || new Date().toISOString(),
            },
          ]
        : [];

    setStageHistory(initialHistory);
    setMeetingsDone(
      Array.isArray(prospect.meetingsDone) ? prospect.meetingsDone : []
    );

    setSocial({
      instagram: prospect.social?.instagram || "",
      linkedin: prospect.social?.linkedin || "",
      facebook: prospect.social?.facebook || "",
      website: prospect.social?.website || "",
      familyNotes: prospect.social?.familyNotes || "",
      birthDate: prospect.social?.birthDate || "",
      pet: prospect.social?.pet || "",
    });
  }, [prospect]);

  useEffect(() => {
    if (!prospect || hasOpenOverlay) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [prospect, hasOpenOverlay, onClose]);

  const totalPremiumArs = useMemo(
    () =>
      policiesState.reduce((sum, pol) => sum + getPolicyAmountArs(pol), 0),
    [policiesState]
  );

  if (!prospect) return null;

  const completedSteps = steps.filter((s) => s.done).length;
  const progressPct = steps.length
    ? Math.round((completedSteps / steps.length) * 100)
    : 0;

  // ==========================================================================
  // 4. HANDLERS DE PÓLIZAS, PASOS Y GUARDADO
  // ==========================================================================
  const copyValue = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(String(value));
      setCopiedField(key);
      setTimeout(() => setCopiedField(""), 1500);
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }
  };

  const handleToggleStep = (stepId) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s))
    );
    setIsDirty(true);
  };

  const handleAddStep = (e) => {
    e.preventDefault();
    if (!newStep.trim()) return;
    setSteps((prev) => [
      ...prev,
      { id: `st-${Date.now()}`, text: newStep.trim(), done: false },
    ]);
    setNewStep("");
    setIsDirty(true);
  };

  const handleDeleteStep = (stepId) => {
    setSteps((prev) => prev.filter((s) => s.id !== stepId));
    setIsDirty(true);
  };

  const startEditPolicy = (pol) => {
    setEditingPolicyId(pol.id);
    setPolicyDraft({
      premiumArs: String(getPolicyAmountArs(pol) || ""),
      startDate: pol.startDate ? String(pol.startDate).slice(0, 10) : "",
      expiresAt: pol.expiresAt ? String(pol.expiresAt).slice(0, 10) : "",
    });
  };

  const cancelEditPolicy = () => {
    setEditingPolicyId(null);
    setPolicyDraft({ premiumArs: "", startDate: "", expiresAt: "" });
  };

  const persistPoliciesMutation = (nextPolicies, historyEntry) => {
    const nextTotal = nextPolicies.reduce(
      (sum, pol) => sum + getPolicyAmountArs(pol),
      0
    );
    const nextHistory = historyEntry
      ? [historyEntry, ...stageHistory]
      : stageHistory;

    setPoliciesState(nextPolicies);
    setStageHistory(nextHistory);
    setIsDirty(false);

    if (onUpdatePolicy) {
      void onUpdatePolicy({
        prospectId: prospect.id,
        policies: nextPolicies,
        policiesCount: nextPolicies.length,
        amountArs: nextTotal,
        stageHistory: nextHistory,
      });
      return;
    }

    void onSave?.({
      ...prospect,
      stage,
      priority,
      planTitle: planTitle.trim(),
      objective: objective.trim(),
      notes: notes.trim(),
      steps,
      policies: nextPolicies,
      policiesCount: nextPolicies.length,
      amountArs: nextTotal,
      stageHistory: nextHistory,
      meetingsDone,
      social,
    });
  };

  const handleSavePolicyEdit = (policyId) => {
    const target = policiesState.find((p) => p.id === policyId);
    if (!target) return;

    const nextAmount =
      Number(
        String(policyDraft.premiumArs).replace(/[^\d.,]/g, "").replace(",", ".")
      ) || 0;
    const nextStart = policyDraft.startDate || target.startDate || "";
    const nextExpiry = policyDraft.expiresAt || target.expiresAt || "";

    const nextPolicies = policiesState.map((pol) =>
      pol.id === policyId
        ? {
            ...pol,
            currency: "ARS",
            premiumArs: nextAmount,
            startDate: nextStart,
            expiresAt: nextExpiry,
            updatedAt: new Date().toISOString().slice(0, 10),
          }
        : pol
    );

    const historyEntry = {
      id: `pol-edit-${Date.now()}`,
      from: `${target.plan || target.code} (${formatArs(getPolicyAmountArs(target))} • Venc. ${formatDate(target.expiresAt)})`,
      to: `Editada: ${formatArs(nextAmount)} • Venc. ${formatDate(nextExpiry)}`,
      at: new Date().toISOString(),
    };

    setEditingPolicyId(null);
    persistPoliciesMutation(nextPolicies, historyEntry);
  };

  const handleRenewPolicy = (policyId) => {
    const target = policiesState.find((pol) => pol.id === policyId);
    const nextExpiry = addOneMonthIso(
      target?.expiresAt || new Date().toISOString().slice(0, 10)
    );

    const nextPolicies = policiesState.map((pol) => {
      if (pol.id !== policyId) return pol;
      return {
        ...pol,
        expiresAt: nextExpiry,
        renewedAt: new Date().toISOString().slice(0, 10),
      };
    });

    const renewalEntry = {
      id: `ren-${Date.now()}`,
      from: target?.expiresAt
        ? `Venc. ${formatDate(target.expiresAt)}`
        : "Renovación",
      to: `Póliza ${target?.plan || target?.code || policyId} renovada +1 mes (${formatDate(nextExpiry)})`,
      at: new Date().toISOString(),
    };

    persistPoliciesMutation(nextPolicies, renewalEntry);
  };

  const handleSaveChanges = () => {
    const prevStage = prospect.stage || "Contactar prospecto";
    const nextHistory =
      prevStage !== stage
        ? [
            {
              id: `chg-${Date.now()}`,
              from: prevStage,
              to: stage,
              at: new Date().toISOString(),
            },
            ...stageHistory,
          ]
        : stageHistory;

    void onSave?.({
      ...prospect,
      stage,
      priority,
      planTitle: planTitle.trim(),
      objective: objective.trim(),
      notes: notes.trim(),
      steps,
      policies: policiesState,
      policiesCount: policiesState.length,
      amountArs: totalPremiumArs,
      stageHistory: nextHistory,
      meetingsDone,
      social,
    });
    setIsDirty(false);
    onClose?.();
  };

  const cleanPhone = String(prospect.phone || "").replace(/[^\d]/g, "");
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : null;
  const telUrl = cleanPhone ? `tel:${prospect.phone}` : null;
  const mailUrl = prospect.email ? `mailto:${prospect.email}` : null;

  const activeFolderMeta =
    FOLDER_TABS.find((t) => t.id === tab) || FOLDER_TABS[0];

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
      className="fixed inset-0 z-[70] flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
    >
      <div className="flex h-full w-full max-w-2xl items-stretch">
        {/* ==================================================================
            5. SIDEBAR DE PESTAÑAS DE CARPETA (CLI / PER / PLN / HIS)
            ================================================================== */}
        <nav
          aria-label="Secciones de la carpeta del cliente"
          className="flex w-13 shrink-0 flex-col justify-start gap-1.5 pt-16 select-none sm:w-16"
        >
          {FOLDER_TABS.map((item) => {
            const isActive = tab === item.id;
            const countBadge =
              item.id === "history"
                ? stageHistory.length + meetingsDone.length
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                title={item.label}
                className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-l-2xl border border-r-0 px-1 py-2.5 transition-all ${
                  isActive
                    ? "bg-bg-card text-navy-ink border-border z-10 -mr-px translate-x-0 shadow-[-8px_4px_18px_rgba(15,23,42,0.16)]"
                    : "translate-x-1 border-slate-700/70 bg-slate-800/95 text-slate-300 hover:translate-x-0 hover:bg-slate-700 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  <CrmIcon name={item.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="mt-1 text-[10px] font-extrabold tracking-wider">
                  {item.short}
                </span>
                {countBadge !== null && (
                  <span className="crm-tabular mt-0.5 text-[9px] font-semibold opacity-75">
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <aside className="bg-bg-main text-brand-ink border-border relative flex h-full flex-1 flex-col overflow-hidden rounded-l-[24px] border-l shadow-2xl">
          {/* ================================================================
              6. HEADER DEL EXPEDIENTE Y BARRA DE ACCIONES
              ================================================================ */}
          <div className="bg-navy-header flex items-center justify-between gap-3 px-5 py-3.5 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-sky-200 uppercase">
                Expediente • {activeFolderMeta.label}
              </span>
              <span
                className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  PRIORITY_BADGE[priority] || PRIORITY_BADGE.Media
                }`}
              >
                {priority}
              </span>
              <span className="bg-navy-pill rounded-md px-2.5 py-0.5 text-[11px] font-semibold text-sky-100">
                {stage}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carpeta"
              className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <CrmIcon name="close" className="h-4 w-4" />
            </button>
          </div>

          <div className="border-border bg-bg-card border-b px-5 py-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="border-border bg-bg-main text-brand-ink inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:border-emerald-300 hover:bg-emerald-50/70"
                  >
                    <CrmIcon
                      name="message"
                      className="h-3.5 w-3.5 text-emerald-600"
                    />
                    WhatsApp
                  </a>
                ) : (
                  <span className="border-border bg-bg-main inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-slate-400">
                    <CrmIcon name="message" className="h-3.5 w-3.5" />
                    WhatsApp
                  </span>
                )}

                {telUrl ? (
                  <a
                    href={telUrl}
                    className="border-border bg-bg-main text-brand-ink inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:border-sky-300 hover:bg-sky-50/70"
                  >
                    <CrmIcon name="phone" className="h-3.5 w-3.5 text-sky-600" />
                    Tel
                  </a>
                ) : (
                  <span className="border-border bg-bg-main inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-slate-400">
                    <CrmIcon name="phone" className="h-3.5 w-3.5" />
                    Tel
                  </span>
                )}

                {mailUrl ? (
                  <a
                    href={mailUrl}
                    className="border-border bg-bg-main text-brand-ink inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:border-indigo-300 hover:bg-indigo-50/70"
                  >
                    <CrmIcon
                      name="mail"
                      className="h-3.5 w-3.5 text-indigo-600"
                    />
                    Mail
                  </a>
                ) : (
                  <span className="border-border bg-bg-main inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-slate-400">
                    <CrmIcon name="mail" className="h-3.5 w-3.5" />
                    Mail
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenEditModal?.(prospect)}
                  className="border-border bg-bg-main text-brand-ink hover:border-navy-header/30 hover:text-navy-ink inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-slate-100"
                >
                  <CrmIcon name="edit" className="h-3.5 w-3.5" />
                  Editar ficha
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSchedule?.(prospect)}
                  className="crm-btn-accent rounded-full px-3.5 py-1 text-xs"
                >
                  <CrmIcon name="calendar" className="h-3.5 w-3.5" />
                  Agendar
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="from-navy-header to-navy-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white shadow-xs">
                  {getInitials(prospect.name)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-navy-ink truncate text-lg font-bold">
                    {prospect.name}
                  </h2>
                  <p className="text-text-muted truncate text-xs font-medium">
                    {prospect.company || "Familia / Empresa"}
                    {prospect.profession ? ` • ${prospect.profession}` : ""}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  prospect.archived
                    ? "crm-case-card case-muted"
                    : "crm-case-pill case-success"
                }`}
              >
                {prospect.archived ? "Archivado" : "Activo"}
              </span>
            </div>
          </div>

          <div className="border-l-navy-header/10 relative flex-1 space-y-4 overflow-y-auto border-l-4 p-5">
            {/* ================================================================
                7. PESTAÑA: CLIENTE (etapa, prioridad, notas y pólizas)
                ================================================================ */}
            {tab === "client" && (
              <>
                <div className="crm-surface grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drawer-stage"
                      className="crm-label-micro mb-1 block"
                    >
                      Etapa actual
                    </label>
                    <select
                      id="drawer-stage"
                      value={stage}
                      onChange={(e) => {
                        setStage(e.target.value);
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs font-medium"
                    >
                      {ALL_STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="drawer-priority"
                      className="crm-label-micro mb-1 block"
                    >
                      Prioridad
                    </label>
                    <select
                      id="drawer-priority"
                      value={priority}
                      onChange={(e) => {
                        setPriority(e.target.value);
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs font-medium"
                    >
                      {PRIORITIES.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="drawer-notes"
                      className="crm-label-micro mb-1 block"
                    >
                      Notas del caso
                    </label>
                    <textarea
                      id="drawer-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => {
                        setNotes(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="Acuerdos, observaciones o próximo foco..."
                      className="crm-input bg-bg-main w-full text-xs"
                    />
                  </div>
                </div>

                <div className="crm-surface rounded-2xl border p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="crm-label-micro text-navy-ink">
                        Coberturas y primas (ARS)
                      </h3>
                      <p className="crm-tabular text-text-muted text-xs">
                        {policiesState.length} póliza(s) • Total mensual:{" "}
                        <strong className="text-navy-ink">
                          {formatArs(totalPremiumArs)}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPolicyModal?.()}
                      className="border-border bg-bg-main text-navy-ink inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-100"
                    >
                      <CrmIcon name="plus" className="h-3.5 w-3.5" />
                      Gestionar pólizas
                    </button>
                  </div>

                  {policiesState.length === 0 ? (
                    <div className="border-border bg-bg-main rounded-xl border border-dashed p-5 text-center">
                      <p className="text-navy-ink text-xs font-semibold">
                        Sin coberturas cargadas
                      </p>
                      <p className="text-text-muted mt-1 text-xs">
                        Agregá pólizas o convenios vigentes para este cliente.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {policiesState.map((pol) => {
                        const expiryMeta = getPolicyExpiryBadge(pol.expiresAt);
                        const amount = getPolicyAmountArs(pol);
                        const isEditing = editingPolicyId === pol.id;

                        return (
                          <div
                            key={pol.id}
                            className="border-border bg-bg-main rounded-xl border px-3.5 py-3 text-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-navy-ink truncate text-sm font-bold">
                                  {pol.plan || pol.carrier}{" "}
                                  <span className="text-accent font-semibold">
                                    ({pol.code})
                                  </span>
                                </p>
                                <p className="crm-tabular text-text-muted mt-0.5 text-xs">
                                  Prima:{" "}
                                  <strong className="text-navy-ink">
                                    {formatArs(amount)}
                                  </strong>{" "}
                                  • Alta {formatDate(pol.startDate)} • Vence{" "}
                                  {formatDate(pol.expiresAt)}
                                </p>
                              </div>

                              <span
                                className={`crm-tabular crm-expiry-badge ${expiryMeta.caseClass} rounded-full px-2.5 py-0.5 text-[11px] font-semibold`}
                              >
                                {expiryMeta.label}
                              </span>
                            </div>

                            <div className="border-border/60 mt-2.5 flex items-center justify-between gap-2 border-t pt-2">
                              <span className="text-text-muted truncate text-[11px]">
                                {pol.category || pol.carrier || "Convenio"}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditing
                                      ? cancelEditPolicy()
                                      : startEditPolicy(pol)
                                  }
                                  className="border-border bg-bg-card text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition"
                                >
                                  <CrmIcon name="edit" className="h-3 w-3" />
                                  {isEditing ? "Cancelar" : "Editar"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRenewPolicy(pol.id)}
                                  className="border-border bg-bg-card text-navy-ink hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition"
                                >
                                  Renovar +1 mes
                                </button>
                              </div>
                            </div>

                            {isEditing && (
                              <div className="border-border bg-bg-card mt-3 space-y-2.5 rounded-xl border p-3">
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                  <div>
                                    <label className="crm-label-micro mb-1 block">
                                      Prima (ARS)
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={policyDraft.premiumArs}
                                      onChange={(e) =>
                                        setPolicyDraft((d) => ({
                                          ...d,
                                          premiumArs: e.target.value,
                                        }))
                                      }
                                      className="crm-input crm-tabular w-full text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="crm-label-micro mb-1 block">
                                      Alta
                                    </label>
                                    <input
                                      type="date"
                                      value={policyDraft.startDate}
                                      onChange={(e) =>
                                        setPolicyDraft((d) => ({
                                          ...d,
                                          startDate: e.target.value,
                                        }))
                                      }
                                      className="crm-input crm-tabular w-full text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="crm-label-micro mb-1 block">
                                      Vencimiento
                                    </label>
                                    <input
                                      type="date"
                                      value={policyDraft.expiresAt}
                                      onChange={(e) =>
                                        setPolicyDraft((d) => ({
                                          ...d,
                                          expiresAt: e.target.value,
                                        }))
                                      }
                                      className="crm-input crm-tabular w-full text-xs"
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={cancelEditPolicy}
                                    className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-lg border px-3 py-1 text-[11px] font-semibold"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSavePolicyEdit(pol.id)}
                                    className="crm-btn-accent px-3 py-1 text-[11px]"
                                  >
                                    Guardar póliza
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================================================================
                8. PESTAÑA: PERSONALES (contacto, redes, familia)
                ================================================================ */}
            {tab === "personal" && (
              <div className="crm-surface space-y-4 rounded-2xl border p-4">
                <h3 className="crm-label-micro text-navy-ink">
                  Datos de contacto y entorno
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { key: "dni", label: "DNI / CUIL", value: prospect.dniCuil },
                    { key: "phone", label: "Teléfono", value: prospect.phone },
                    { key: "email", label: "Correo", value: prospect.email },
                    { key: "birth", label: "Nacimiento", value: social.birthDate },
                  ].map((field) => (
                    <div
                      key={field.key}
                      className="border-border bg-bg-main flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="crm-label-micro">{field.label}</p>
                        <p className="text-navy-ink truncate text-xs font-semibold">
                          {field.value || "—"}
                        </p>
                      </div>
                      {field.value && (
                        <button
                          type="button"
                          onClick={() => copyValue(field.key, field.value)}
                          className="border-border bg-bg-card text-accent cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold"
                        >
                          {copiedField === field.key ? "Copiado" : "Copiar"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="crm-label-micro mb-1 block">
                      Instagram / Red
                    </label>
                    <input
                      value={social.instagram}
                      onChange={(e) => {
                        setSocial((s) => ({ ...s, instagram: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="crm-label-micro mb-1 block">
                      Mascota / detalle
                    </label>
                    <input
                      value={social.pet}
                      onChange={(e) => {
                        setSocial((s) => ({ ...s, pet: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="crm-label-micro mb-1 block">
                      Notas familiares
                    </label>
                    <textarea
                      rows={2}
                      value={social.familyNotes}
                      onChange={(e) => {
                        setSocial((s) => ({
                          ...s,
                          familyNotes: e.target.value,
                        }));
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================
                9. PESTAÑA: PLAN (título, objetivo y checklist de pasos)
                ================================================================ */}
            {tab === "plan" && (
              <div className="crm-surface space-y-4 rounded-2xl border p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="crm-label-micro text-navy-ink">
                      Plan y próximos pasos
                    </h3>
                    <span className="crm-tabular text-accent text-xs font-bold">
                      {progressPct}% • {completedSteps}/{steps.length}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPct}
                    className="bg-bg-main border-border/70 h-2.5 w-full overflow-hidden rounded-full border"
                  >
                    <div
                      style={{ width: `${progressPct}%` }}
                      className="from-accent to-primary h-full rounded-full bg-gradient-to-r transition-all duration-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="crm-label-micro mb-1 block">
                      Título del plan
                    </label>
                    <input
                      value={planTitle}
                      onChange={(e) => {
                        setPlanTitle(e.target.value);
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="crm-label-micro mb-1 block">
                      Objetivo
                    </label>
                    <input
                      value={objective}
                      onChange={(e) => {
                        setObjective(e.target.value);
                        setIsDirty(true);
                      }}
                      className="crm-input w-full text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {steps.map((st) => (
                    <div
                      key={st.id}
                      className="border-border bg-bg-main flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={Boolean(st.done)}
                          onChange={() => handleToggleStep(st.id)}
                        />
                        <span
                          className={`truncate ${
                            st.done
                              ? "text-text-muted line-through"
                              : "text-navy-ink font-medium"
                          }`}
                        >
                          {st.text}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleDeleteStep(st.id)}
                        aria-label={`Eliminar paso ${st.text}`}
                        className="text-text-muted shrink-0 cursor-pointer rounded-lg p-1 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <CrmIcon name="trash" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddStep} className="flex gap-2">
                  <input
                    value={newStep}
                    onChange={(e) => setNewStep(e.target.value)}
                    placeholder="Agregar siguiente paso..."
                    className="crm-input flex-1 text-xs"
                  />
                  <button type="submit" className="crm-btn-accent px-3 py-2 text-xs">
                    Agregar
                  </button>
                </form>
              </div>
            )}


            {/* ================================================================
                10. PESTAÑA: HISTORIAL (reuniones realizadas y movimientos)
                ================================================================ */}
            {tab === "history" && (
              <div className="crm-surface space-y-2.5 rounded-2xl border p-4">
                <h3 className="crm-label-micro text-navy-ink">
                  Reuniones, movimientos y renovaciones
                </h3>
                {stageHistory.length === 0 && meetingsDone.length === 0 ? (
                  <p className="text-text-muted text-xs">
                    Sin movimientos registrados.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {meetingsDone.map((m) => (
                      <div
                        key={m.id}
                        className="crm-case-card case-success rounded-xl px-3.5 py-2.5 text-xs"
                      >
                        <p className="font-bold">{m.title}</p>
                        <p className="crm-tabular text-[11px] opacity-80">
                          {formatDate(m.date)}
                          {m.notes ? ` • ${m.notes}` : ""}
                        </p>
                      </div>
                    ))}
                    {stageHistory.map((h) => (
                      <div
                        key={h.id}
                        className="border-border bg-bg-main rounded-xl border px-3.5 py-2.5 text-xs"
                      >
                        <p className="text-navy-ink font-semibold">
                          {h.from ? `${h.from} → ` : ""}
                          {h.to}
                        </p>
                        <p className="crm-tabular text-text-muted text-[11px]">
                          {formatDateTime(h.at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ================================================================
              11. FOOTER DE ACCIONES
              ================================================================ */}
          <div className="border-border bg-bg-card flex items-center justify-between gap-3 border-t px-5 py-3.5">
            {onArchive && !prospect.archived ? (
              <button
                type="button"
                onClick={() => onArchive(prospect.id)}
                className="cursor-pointer rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Archivar expediente
              </button>
            ) : (
              <span className="text-text-muted text-xs">
                {isDirty ? "Cambios sin guardar" : "Al día"}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                className="crm-btn-accent px-4 py-2 text-xs"
              >
                Guardar cambios
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
