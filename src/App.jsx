// ============================================================================
// 0. IMPORTS Y CONFIGURACIÓN
// ============================================================================
import { useEffect, useRef, useState } from "react";
import {
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./database/firebase";
import { deleteClientDocument } from "./database/clientDocuments";
import { AuthGate } from "./components/auth/AuthGate";
import { CrmShell } from "./components/layout/CrmShell";
import { AgendaView } from "./components/view/AgendaView";
import { ProductsView } from "./components/ProductsView";
import { ProspectDrawer } from "./components/prospects/ProspectDrawer";
import { ProspectModal } from "./components/prospects/ProspectModal";
import { PolicyModal } from "./components/prospects/PolicyModal";
import {
  COLLECTIONS,
  stripUndefined,
  subscribeUserCollection,
  upsertItem,
  patchItem,
  removeItem,
  markAllAlertsReadFs,
  togglePolicyOnProspect,
  appendStageHistory,
} from "./services/dataSource";
import { syncAutomatedAlerts } from "./services/alertsEngine";

// ============================================================================
// 1. HELPERS DE NORMALIZACIÓN Y REGLAS DE ETAPA
// ============================================================================
function normalizeName(value = "") {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ");
}

function resolveStageForBookedMeeting(currentStage, topic = "") {
  const lowerTopic = String(topic || "").toLowerCase();
  const isSecondMeeting =
    lowerTopic.includes("2ª reunión") || lowerTopic.includes("2a reunión");

  if (isSecondMeeting) {
    if (
      currentStage === "Contactar prospecto" ||
      currentStage === "Primera reunión agendada" ||
      currentStage === "Primera reunión realizada"
    ) {
      return "Segunda reunión agendada";
    }
    return currentStage;
  }

  if (
    !currentStage ||
    currentStage === "Contactar prospecto" ||
    currentStage === "Reagendar"
  ) {
    return "Primera reunión agendada";
  }

  return currentStage;
}

// ============================================================================
// 2. WORKSPACE PRINCIPAL DEL CRM
// ============================================================================
function CrmWorkspace({ user, profile, logout }) {
  const uid = user?.uid;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [activeView, setActiveView] = useState("dashboard");
  const [syncError, setSyncError] = useState("");
  const [agendaFocusDate, setAgendaFocusDate] = useState(todayIso);
  const [agendaFocusClient, setAgendaFocusClient] = useState("");
  const [agendaModalRequest, setAgendaModalRequest] = useState(null);

  const [prospects, setProspects] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedProspect, setSelectedProspect] = useState(null);
  const [editingProspect, setEditingProspect] = useState(null);
  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const alertSyncLockRef = useRef(false);

  // ==========================================================================
  // 3. SUSCRIPCIONES FIRESTORE Y MOTOR DE ALERTAS
  // ==========================================================================
  useEffect(() => {
    if (!uid) return;

    const onSubError = (err) => {
      console.error("[App:subscribe]", err);
      setSyncError("Error al sincronizar datos. Verificá tu sesión.");
    };

    const unsubs = [
      subscribeUserCollection(uid, COLLECTIONS.prospects, setProspects, onSubError),
      subscribeUserCollection(uid, COLLECTIONS.alerts, setAlerts, onSubError),
      subscribeUserCollection(uid, COLLECTIONS.appointments, setAppointments, onSubError),
      subscribeUserCollection(uid, COLLECTIONS.products, setProducts, onSubError),
    ];

    return () => unsubs.forEach((u) => u());
  }, [uid]);

  useEffect(() => {
    if (!selectedProspect?.id || activeView !== "prospects") return;
    const fresh = prospects.find((p) => p.id === selectedProspect.id) || null;
    if (fresh) {
      setSelectedProspect(fresh);
    } else {
      setSelectedProspect(null);
    }
  }, [prospects, selectedProspect?.id, activeView]);

  useEffect(() => {
    if (!uid) return;

    const runSync = async () => {
      if (alertSyncLockRef.current) return;
      alertSyncLockRef.current = true;
      try {
        await syncAutomatedAlerts({
          uid,
          prospects,
          appointments,
          existingAlerts: alerts,
          now: new Date(),
        });
      } catch (err) {
        console.error("[App:syncAutomatedAlerts]", err);
      } finally {
        alertSyncLockRef.current = false;
      }
    };

    runSync();
    const interval = setInterval(runSync, 60_000);
    return () => clearInterval(interval);
  }, [uid, prospects, appointments, alerts]);

  const activeProspects = prospects.filter((p) => !p.archived);

  // ==========================================================================
  // 4. HANDLERS DE PROSPECTOS, PÓLIZAS Y DOCUMENTACIÓN
  // ==========================================================================
  const persistProspect = async (updated) => {
    return upsertItem(uid, COLLECTIONS.prospects, {
      ...updated,
      archived: Boolean(updated.archived),
    });
  };

  const saveProspectFromModal = async (updated) => {
    const isEditing = Boolean(editingProspect?.id);
    setProspectModalOpen(false);
    setEditingProspect(null);
    setSyncError("");

    try {
      const id = await persistProspect(updated);
      if (isEditing && selectedProspect?.id === id) {
        setSelectedProspect((prev) => ({ ...(prev || {}), ...updated, id }));
      }
      return true;
    } catch (err) {
      console.error("[App:saveProspectFromModal]", err);
      setSyncError("No se pudo guardar el prospecto.");
      return false;
    }
  };

  const saveProspectFromDrawer = async (updated) => {
    setSelectedProspect(null);
    setSyncError("");

    try {
      await persistProspect(updated);
      return true;
    } catch (err) {
      console.error("[App:saveProspectFromDrawer]", err);
      setSyncError("No se pudo guardar el prospecto.");
      return false;
    }
  };

  const handleUpdatePoliciesInDrawer = async ({
    prospectId,
    policies,
    policiesCount,
    amountArs,
    stageHistory,
  }) => {
    if (!prospectId) return;
    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.prospects, prospectId, {
        policies,
        policiesCount,
        amountArs,
        stageHistory,
      });
    } catch (err) {
      console.error("[App:handleUpdatePoliciesInDrawer]", err);
      setSyncError("No se pudo actualizar la póliza.");
      throw err;
    }
  };

  const updatePolicy = async (policyOrId, mode) => {
    if (!selectedProspect) return;
    const updated = togglePolicyOnProspect(selectedProspect, policyOrId, mode);
    if (!updated) return;

    const nextAmountArs = (updated.policies || []).reduce(
      (sum, pol) => sum + (Number(pol?.premiumArs ?? 0) || 0),
      0
    );

    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.prospects, updated.id, {
        policies: updated.policies,
        policiesCount: updated.policies.length,
        amountArs: nextAmountArs,
      });
    } catch (err) {
      console.error("[App:updatePolicy]", err);
      setSyncError("No se pudo actualizar la póliza.");
    }
  };

  const handleUploadDocument = async (prospectId, payload) => {
    const target = prospects.find((p) => p.id === prospectId);
    if (!target) return null;

    try {
      setSyncError("");
      const existingDocs = Array.isArray(target.documents) ? target.documents : [];
      const nextOrder = existingDocs.length + 1;

      const meta =
        payload && typeof payload === "object" && payload.url
          ? { ...payload, order: payload.order || nextOrder }
          : payload;

      await patchItem(uid, COLLECTIONS.prospects, prospectId, {
        documents: [...existingDocs, meta],
      });
      return meta;
    } catch (err) {
      console.error("[App:handleUploadDocument]", err);
      setSyncError("No se pudo guardar el documento.");
      throw err;
    }
  };

  const handleDeleteDocument = async (prospectId, docItem) => {
    const target = prospects.find((p) => p.id === prospectId);
    if (!target || !docItem?.id) return;

    try {
      setSyncError("");
      await deleteClientDocument();
      const nextDocs = (target.documents || []).filter((d) => d.id !== docItem.id);
      await patchItem(uid, COLLECTIONS.prospects, prospectId, {
        documents: nextDocs,
      });
    } catch (err) {
      console.error("[App:handleDeleteDocument]", err);
      setSyncError("No se pudo eliminar el documento.");
      throw err;
    }
  };

  const handleUpdateStage = async (id, stage) => {
    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.prospects, id, { stage });
    } catch (err) {
      console.error("[App:handleUpdateStage]", err);
      setSyncError("No se pudo actualizar la etapa.");
    }
  };

  const handleArchiveProspect = async (id) => {
    if (selectedProspect?.id === id) setSelectedProspect(null);
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.prospects, {
        id,
        archived: true,
        archivedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("[App:handleArchiveProspect]", err);
      setSyncError("No se pudo archivar el prospecto.");
    }
  };

  const handleRestoreProspect = async (id) => {
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.prospects, { id, archived: false });
    } catch (err) {
      console.error("[App:handleRestoreProspect]", err);
      setSyncError("No se pudo restaurar el prospecto.");
    }
  };

  const handleDeleteProspect = async (id) => {
    if (selectedProspect?.id === id) setSelectedProspect(null);
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.prospects, id);
    } catch (err) {
      console.error("[App:handleDeleteProspect]", err);
      setSyncError("No se pudo eliminar el prospecto.");
    }
  };

  // ==========================================================================
  // 5. HANDLERS DE TURNOS, PRODUCTOS Y ALERTAS
  // ==========================================================================
  const handleAddAppointment = async (appt) => {
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.appointments, {
        ...appt,
        muted: Boolean(appt?.muted),
        createdAt: appt?.createdAt || serverTimestamp(),
      });

      const targetName = normalizeName(appt?.clientName || appt?.title || "");
      const matchedProspect =
        prospects.find((p) => normalizeName(p.name) === targetName) || null;

      if (matchedProspect && !appt?.muted) {
        const nextStage = resolveStageForBookedMeeting(
          matchedProspect.stage,
          appt?.topic
        );
        if (nextStage !== matchedProspect.stage) {
          const reason = appt?.sourceAlertId
            ? `Reserva desde alerta (${appt.date} ${appt.time})`
            : `Reunión agendada (${appt.date} ${appt.time})`;
          await patchItem(uid, COLLECTIONS.prospects, matchedProspect.id, {
            stage: nextStage,
            stageHistory: appendStageHistory(matchedProspect, nextStage, reason),
          });
        }
      }

      if (appt?.sourceAlertId) {
        await patchItem(uid, COLLECTIONS.alerts, appt.sourceAlertId, {
          read: true,
          bookedAt: serverTimestamp(),
          bookedAppointmentDate: appt.date,
          bookedAppointmentTime: appt.time,
        });
      }
    } catch (err) {
      console.error("[App:handleAddAppointment]", err);
      setSyncError("No se pudo guardar el turno.");
    }
  };

  const handleUpdateAppointment = async (id, patch) => {
    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.appointments, id, {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("[App:handleUpdateAppointment]", err);
      setSyncError("No se pudo actualizar el turno.");
    }
  };

  const handleDeleteAppointment = async (id) => {
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.appointments, id);
    } catch (err) {
      console.error("[App:handleDeleteAppointment]", err);
      setSyncError("No se pudo eliminar el turno.");
    }
  };

  const handleUpsertProduct = async (product) => {
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.products, product);
    } catch (err) {
      console.error("[App:handleUpsertProduct]", err);
      setSyncError("No se pudo guardar el producto.");
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.products, id);
    } catch (err) {
      console.error("[App:handleDeleteProduct]", err);
      setSyncError("No se pudo eliminar el producto.");
    }
  };

  const handleToggleAlertRead = async (alertOrId, nextReadValue) => {
    const id = typeof alertOrId === "string" ? alertOrId : alertOrId?.id;
    if (!id) return;
    const current = alerts.find((a) => a.id === id);
    const nextRead =
      typeof nextReadValue === "boolean"
        ? nextReadValue
        : !Boolean(current?.read);

    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.alerts, id, { read: nextRead });
    } catch (err) {
      console.error("[App:handleToggleAlertRead]", err);
    }
  };

  const handleArchiveAlert = async (id, archived = true) => {
    if (!id) return;
    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.alerts, id, {
        archived: Boolean(archived),
        read: archived ? true : false,
        archivedAt: archived ? serverTimestamp() : null,
      });
    } catch (err) {
      console.error("[App:handleArchiveAlert]", err);
      setSyncError("No se pudo actualizar el historial de la alerta.");
    }
  };

  const handleDeleteAlert = async (id) => {
    if (!id) return;
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.alerts, id);
    } catch (err) {
      console.error("[App:handleDeleteAlert]", err);
      setSyncError("No se pudo eliminar la alerta.");
    }
  };

  const handleMarkAllAlertsRead = async () => {
    try {
      setSyncError("");
      await markAllAlertsReadFs(uid, alerts);
    } catch (err) {
      console.error("[App:handleMarkAllAlertsRead]", err);
    }
  };

  const handleToggleAlertMute = async (alertItem, nextMuted) => {
    if (!alertItem?.id) return;
    try {
      setSyncError("");
      const batch = writeBatch(db);
      const alertRef = doc(db, "users", uid, COLLECTIONS.alerts, alertItem.id);
      batch.set(
        alertRef,
        stripUndefined({
          muted: Boolean(nextMuted),
          mutedAt: nextMuted ? serverTimestamp() : null,
          read: nextMuted ? true : alertItem.read,
        }),
        { merge: true }
      );

      if (alertItem.appointmentId) {
        const apptRef = doc(
          db,
          "users",
          uid,
          COLLECTIONS.appointments,
          alertItem.appointmentId
        );
        batch.set(
          apptRef,
          stripUndefined({
            muted: Boolean(nextMuted),
            mutedAt: nextMuted ? serverTimestamp() : null,
          }),
          { merge: true }
        );
      }

      await batch.commit();
    } catch (err) {
      console.error("[App:handleToggleAlertMute]", err);
      setSyncError("No se pudo actualizar la alerta.");
    }
  };

  // ==========================================================================
  // 6. NAVEGACIÓN DESDE ALERTAS / AGENDA Y MODALES
  // ==========================================================================
  const openProspectByIdOrName = ({ prospectId, clientName } = {}) => {
    const byId = prospectId
      ? prospects.find((p) => p.id === prospectId)
      : null;
    const targetName = normalizeName(clientName);
    const byName =
      !byId && targetName
        ? prospects.find((p) => normalizeName(p.name) === targetName)
        : null;

    const match = byId || byName;
    if (match) {
      setAgendaModalRequest(null);
      setActiveView("prospects");
      setSelectedProspect(match);
    }
  };

  const handleNavigateFromAlert = (alertOrTarget, mode) => {
    if (!alertOrTarget) return;

    if (mode === "client" || mode === "agenda") {
      const alertItem = alertOrTarget;
      const clientName = alertItem.clientName || "";
      const prospectId = alertItem.prospectId || null;

      if (mode === "client") {
        openProspectByIdOrName({ prospectId, clientName });
        return;
      }

      const targetDate =
        alertItem.details?.expiresAt || alertItem.targetDate || todayIso;
      const topic =
        alertItem.type === "policy_due"
          ? `Renovación de póliza — ${alertItem.details?.productName || clientName}`
          : alertItem.title || "Seguimiento";

      setSelectedProspect(null);
      setActiveView("agenda");
      setAgendaFocusDate(targetDate);
      setAgendaFocusClient(clientName);
      setAgendaModalRequest({
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        clientName,
        date: targetDate,
        topic,
        sourceAlertId: alertItem.id || null,
      });
      return;
    }

    const target = alertOrTarget;
    if (target.view === "agenda") {
      setSelectedProspect(null);
      setActiveView("agenda");
      if (target.date) setAgendaFocusDate(target.date);
      setAgendaFocusClient(target.clientName || "");
      if (target.openModal) {
        setAgendaModalRequest({
          requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          clientName: target.clientName || "",
          date: target.date || todayIso,
          topic: target.topic || "",
          sourceAlertId: target.sourceAlertId || null,
        });
      }
      return;
    }

    if (target.view === "prospects") {
      openProspectByIdOrName({
        prospectId: target.prospectId,
        clientName: target.clientName,
      });
    }
  };

  const handleOpenScheduleFromDrawer = (prospectItem) => {
    const target = prospectItem || selectedProspect;
    if (!target) return;
    setSelectedProspect(null);
    setActiveView("agenda");
    setAgendaFocusDate(todayIso);
    setAgendaFocusClient(target.name || "");
    setAgendaModalRequest({
      requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientName: target.name || "",
      date: todayIso,
      topic: "Seguimiento",
      sourceAlertId: null,
    });
  };

  const handleLogoutAndReset = async () => {
    setActiveView("dashboard");
    setSelectedProspect(null);
    setEditingProspect(null);
    setProspectModalOpen(false);
    setPolicyModalOpen(false);
    setAgendaModalRequest(null);
    await logout?.();
  };

  const hasOpenOverlay = Boolean(
    prospectModalOpen || policyModalOpen || agendaModalRequest
  );

  const resolvedCurrentUser = {
    ...(user || {}),
    ...(profile || {}),
    displayName:
      profile?.displayName ||
      user?.displayName ||
      profile?.name ||
      user?.name ||
      "",
    photoURL: profile?.photoURL || user?.photoURL || "",
  };

  return (
    <>
      <CrmShell
        currentUser={resolvedCurrentUser}
        onLogout={handleLogoutAndReset}
        activeView={activeView}
        onChangeView={(v) => {
          setActiveView(v);
          if (v !== "agenda") setAgendaModalRequest(null);
        }}
        prospects={prospects}
        alerts={alerts}
        appointments={appointments}
        products={products}
        productsCount={products.length}
        syncError={syncError}
        onClearSyncError={() => setSyncError("")}
        onOpenNewProspect={() => {
          setEditingProspect(null);
          setProspectModalOpen(true);
        }}
        onSelectProspect={(p) => setSelectedProspect(p)}
        onUpdateStage={handleUpdateStage}
        onRestoreProspect={handleRestoreProspect}
        onDeleteProspect={handleDeleteProspect}
        onToggleAlertRead={handleToggleAlertRead}
        onArchiveAlert={handleArchiveAlert}
        onDeleteAlert={handleDeleteAlert}
        onMarkAllAlertsRead={handleMarkAllAlertsRead}
        onToggleAlertMute={handleToggleAlertMute}
        onOpenAlertTarget={handleNavigateFromAlert}
        renderAgenda={() => (
          <AgendaView
            appointments={appointments}
            prospects={activeProspects}
            initialDate={agendaFocusDate}
            focusClientName={agendaFocusClient}
            modalRequest={agendaModalRequest}
            onConsumeModalRequest={() => setAgendaModalRequest(null)}
            onAddAppointment={handleAddAppointment}
            onUpdateAppointment={handleUpdateAppointment}
            onDeleteAppointment={handleDeleteAppointment}
            onOpenProspect={(target) =>
              openProspectByIdOrName(
                typeof target === "string" ? { clientName: target } : target
              )
            }
          />
        )}
        renderProducts={() => (
          <ProductsView
            products={products}
            prospects={activeProspects}
            onUpsertProduct={handleUpsertProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}
      />

      <ProspectDrawer
        prospect={selectedProspect}
        hasOpenOverlay={hasOpenOverlay}
        onClose={() => setSelectedProspect(null)}
        onSave={saveProspectFromDrawer}
        onUpdatePolicy={handleUpdatePoliciesInDrawer}
        onUploadDocument={handleUploadDocument}
        onDeleteDocument={handleDeleteDocument}
        onArchive={handleArchiveProspect}
        onOpenEditModal={(p) => {
          setEditingProspect(p);
          setProspectModalOpen(true);
        }}
        onOpenPolicyModal={() => setPolicyModalOpen(true)}
        onOpenSchedule={handleOpenScheduleFromDrawer}
      />

      <ProspectModal
        open={prospectModalOpen}
        initialData={editingProspect}
        onClose={() => {
          setProspectModalOpen(false);
          setEditingProspect(null);
        }}
        onSave={saveProspectFromModal}
      />

      <PolicyModal
        open={policyModalOpen}
        prospect={selectedProspect}
        products={products}
        onClose={() => setPolicyModalOpen(false)}
        onTogglePolicy={updatePolicy}
      />
    </>
  );
}

// ============================================================================
// 7. ROOT CON AUTH GATE
// ============================================================================
export function App() {
  return (
    <AuthGate>
      {(authProps) => <CrmWorkspace {...authProps} />}
    </AuthGate>
  );
}

export default App;

