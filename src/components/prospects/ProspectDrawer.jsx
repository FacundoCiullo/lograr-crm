import { useEffect, useMemo, useRef, useState } from "react";
import { CrmIcon } from "../ui/CrmIcon";
import { ProspectDocumentsTab } from "./ProspectDocumentsTab";

import {
  FOLDER_TABS,
  PRIORITY_BADGE,
  addOneMonthIso,
  formatArs,
  formatDate,
  getInitials,
  getPolicyAmountArs,
} from "./drawer/prospectDrawerHelpers";
import { ProspectFolderSidebar } from "./drawer/ProspectFolderSidebar";
import { ProspectClientTab } from "./drawer/ProspectClientTab";
import { ProspectPersonalTab } from "./drawer/ProspectPersonalTab";
import { ProspectPlanTab } from "./drawer/ProspectPlanTab";
import { ProspectHistoryTab } from "./drawer/ProspectHistoryTab";

export function ProspectDrawer({
  prospect,
  hasOpenOverlay = false,
  onClose,
  onSave,
  onUpdatePolicy,
  onUploadDocument,
  onDeleteDocument,
  onArchive,
  onOpenEditModal,
  onOpenPolicyModal,
  onOpenSchedule,
}) {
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
  const [saveError, setSaveError] = useState("");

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
    setSaveError("");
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
  const documentsCount = Array.isArray(prospect.documents)
    ? prospect.documents.length
    : 0;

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

  const persistPoliciesMutation = async (nextPolicies, historyEntry) => {
    const nextTotal = nextPolicies.reduce(
      (sum, pol) => sum + getPolicyAmountArs(pol),
      0
    );
    const nextHistory = historyEntry
      ? [historyEntry, ...stageHistory]
      : stageHistory;

    setSaveError("");

    try {
      if (onUpdatePolicy) {
        await onUpdatePolicy({
          prospectId: prospect.id,
          policies: nextPolicies,
          policiesCount: nextPolicies.length,
          amountArs: nextTotal,
          stageHistory: nextHistory,
        });
      } else {
        await onSave?.({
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
      }

      setPoliciesState(nextPolicies);
      setStageHistory(nextHistory);
      setIsDirty(false);
    } catch (err) {
      console.error("[ProspectDrawer:persistPoliciesMutation]", err);
      setSaveError("No se pudo actualizar la póliza. Intentá de nuevo.");
    }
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
    void persistPoliciesMutation(nextPolicies, historyEntry);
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

    void persistPoliciesMutation(nextPolicies, renewalEntry);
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
  const telUrl = cleanPhone ? `tel:${cleanPhone}` : null;
  const mailUrl = prospect.email ? `mailto:${String(prospect.email).trim()}` : null;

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
      <div className="flex h-full w-full max-w-2xl items-stretch gap-0">
        <ProspectFolderSidebar
          tab={tab}
          onSelectTab={setTab}
          documentsCount={documentsCount}
          historyCount={stageHistory.length + meetingsDone.length}
        />

        <aside className="bg-bg-card text-brand-ink border-border relative flex h-full flex-1 flex-col overflow-hidden rounded-l-[24px] border border-l-0 shadow-2xl">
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
                    rel="noopener noreferrer"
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

            {saveError && (
              <p className="crm-case-card case-urgent mt-3 rounded-xl px-3 py-2 text-xs font-semibold">
                {saveError}
              </p>
            )}
          </div>

          <div className="bg-bg-card relative flex-1 space-y-4 overflow-y-auto p-5">
            {tab === "client" && (
              <ProspectClientTab
                stage={stage}
                priority={priority}
                notes={notes}
                policiesState={policiesState}
                totalPremiumArs={totalPremiumArs}
                editingPolicyId={editingPolicyId}
                policyDraft={policyDraft}
                onChangeStage={(v) => {
                  setStage(v);
                  setIsDirty(true);
                }}
                onChangePriority={(v) => {
                  setPriority(v);
                  setIsDirty(true);
                }}
                onChangeNotes={(v) => {
                  setNotes(v);
                  setIsDirty(true);
                }}
                onOpenPolicyModal={onOpenPolicyModal}
                onStartEditPolicy={startEditPolicy}
                onCancelEditPolicy={cancelEditPolicy}
                onChangePolicyDraft={setPolicyDraft}
                onSavePolicyEdit={handleSavePolicyEdit}
                onRenewPolicy={handleRenewPolicy}
              />
            )}

            {tab === "personal" && (
              <ProspectPersonalTab
                prospect={prospect}
                social={social}
                copiedField={copiedField}
                onCopyValue={copyValue}
                onChangeSocial={(key, val) => {
                  setSocial((s) => ({ ...s, [key]: val }));
                  setIsDirty(true);
                }}
              />
            )}

            {tab === "plan" && (
              <ProspectPlanTab
                planTitle={planTitle}
                objective={objective}
                steps={steps}
                newStep={newStep}
                completedSteps={completedSteps}
                progressPct={progressPct}
                onChangePlanTitle={(v) => {
                  setPlanTitle(v);
                  setIsDirty(true);
                }}
                onChangeObjective={(v) => {
                  setObjective(v);
                  setIsDirty(true);
                }}
                onChangeNewStep={setNewStep}
                onAddStep={handleAddStep}
                onToggleStep={handleToggleStep}
                onDeleteStep={handleDeleteStep}
              />
            )}

            {tab === "documentation" && (
              <ProspectDocumentsTab
                prospect={prospect}
                onUploadDocument={onUploadDocument}
                onDeleteDocument={onDeleteDocument}
              />
            )}

            {tab === "history" && (
              <ProspectHistoryTab stageHistory={stageHistory} />
            )}
          </div>

          <div className="border-border bg-bg-card flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3">
            {onArchive && !prospect.archived ? (
              <button
                type="button"
                onClick={() => onArchive(prospect.id)}
                className="cursor-pointer rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Archivar
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border-border text-text-muted cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-semibold"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={!isDirty}
                className="crm-btn-accent cursor-pointer rounded-xl px-4 py-1.5 text-xs disabled:opacity-50"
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
