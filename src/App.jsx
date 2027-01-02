import { useEffect, useState } from "react";
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./database/firebase";
import { AuthGate } from "./components/auth/AuthGate";
import { CrmShell } from "./components/CrmShell";
import { AgendaView } from "./components/AgendaView";
import { ProductsView } from "./components/ProductsView";
import { ProspectDrawer } from "./components/ProspectDrawer";
import { ProspectModal } from "./components/ProspectModal";
import { PolicyModal } from "./components/PolicyModal";
import { AppointmentModal } from "./components/AppointmentModal";
import {
  COLLECTIONS,
  stripUndefined,
  subscribeUserCollection,
  upsertItem,
  patchItem,
  removeItem,
  markAllAlertsReadFs,
  togglePolicyOnProspect,
} from "./services/dataSource";

// ============================================================================
// 1. WORKSPACE PRINCIPAL DEL CRM
// ============================================================================
function CrmWorkspace({ user, profile, logout }) {
  const uid = user.uid;
  const [activeView, setActiveView] = useState("prospects");
  const [syncError, setSyncError] = useState("");

  const [prospects, setProspects] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedProspect, setSelectedProspect] = useState(null);
  const [editingProspect, setEditingProspect] = useState(null);
  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [appointmentClientName, setAppointmentClientName] = useState("");

  // ==========================================================================
  // 2. SUSCRIPCIONES FIRESTORE Y SINCRONIZACIÓN DE CARPETA
  // ==========================================================================
  useEffect(() => {
    const onSubError = (err) => {
      setSyncError(
        err?.message ||
          "Error al sincronizar datos con Firestore. Verificá reglas y sesión."
      );
    };

    const unsubs = [
      subscribeUserCollection(
        uid,
        COLLECTIONS.prospects,
        setProspects,
        onSubError
      ),
      subscribeUserCollection(uid, COLLECTIONS.alerts, setAlerts, onSubError),
      subscribeUserCollection(
        uid,
        COLLECTIONS.appointments,
        setAppointments,
        onSubError
      ),
      subscribeUserCollection(
        uid,
        COLLECTIONS.products,
        setProducts,
        onSubError
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [uid]);

  useEffect(() => {
    if (!selectedProspect?.id) return;
    const fresh = prospects.find((p) => p.id === selectedProspect.id) || null;
    if (fresh && !fresh.archived) {
      setSelectedProspect(fresh);
    } else if (fresh?.archived) {
      setSelectedProspect(null);
    }
  }, [prospects, selectedProspect?.id]);

  const activeProspects = prospects.filter((p) => !p.archived);

  // ==========================================================================
  // 3. HANDLERS DE PROSPECTOS Y PÓLIZAS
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
      setSyncError(
        err?.message || "No se pudo guardar el prospecto en Firestore."
      );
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
      setSyncError(
        err?.message || "No se pudo guardar el prospecto en Firestore."
      );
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
      setSyncError(
        err?.message || "No se pudo actualizar la póliza en Firestore."
      );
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
      setSyncError(err?.message || "No se pudo actualizar la póliza.");
    }
  };

  const handleUpdateStage = async (id, stage) => {
    try {
      setSyncError("");
      await patchItem(uid, COLLECTIONS.prospects, id, { stage });
    } catch (err) {
      console.error("[App:handleUpdateStage]", err);
      setSyncError(err?.message || "No se pudo actualizar la etapa.");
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
      setSyncError(
        err?.message || "No se pudo mover el prospecto al historial."
      );
    }
  };

  const handleRestoreProspect = async (id) => {
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.prospects, {
        id,
        archived: false,
      });
    } catch (err) {
      console.error("[App:handleRestoreProspect]", err);
      setSyncError(
        err?.message || "No se pudo recuperar el prospecto del historial."
      );
    }
  };

  const handleDeleteProspect = async (id) => {
    if (selectedProspect?.id === id) setSelectedProspect(null);
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.prospects, id);
    } catch (err) {
      console.error("[App:handleDeleteProspect]", err);
      setSyncError(err?.message || "No se pudo eliminar el prospecto.");
    }
  };

  // ==========================================================================
  // 4. HANDLERS DE TURNOS, PRODUCTOS Y ALERTAS
  // ==========================================================================
  const handleAddAppointment = async (appt) => {
    try {
      setSyncError("");
      await upsertItem(uid, COLLECTIONS.appointments, {
        ...appt,
        muted: Boolean(appt?.muted),
        createdAt: appt?.createdAt || serverTimestamp(),
      });
    } catch (err) {
      console.error("[App:handleAddAppointment]", err);
      setSyncError(err?.message || "No se pudo guardar el turno.");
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
      setSyncError(err?.message || "No se pudo actualizar el turno.");
    }
  };

  const handleDeleteAppointment = async (id) => {
    try {
      setSyncError("");
      await removeItem(uid, COLLECTIONS.appointments, id);
    } catch (err) {
      console.error("[App:handleDeleteAppointment]", err);
      setSyncError(err?.message || "No se pudo eliminar el turno.");
    }
  };

  const handleChangeProducts = async (nextProducts) => {
    const prevById = new Map(products.map((p) => [p.id, p]));
    const nextById = new Map(nextProducts.map((p) => [p.id, p]));
    const batch = writeBatch(db);

    try {
      setSyncError("");
      for (const item of nextProducts) {
        const id =
          item.id ||
          doc(collection(db, "users", uid, COLLECTIONS.products)).id;
        const prev = prevById.get(id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify(item)) {
          batch.set(
            doc(db, "users", uid, COLLECTIONS.products, id),
            stripUndefined({ ...item, id, updatedAt: serverTimestamp() }),
            { merge: true }
          );
        }
      }

      for (const [id] of prevById) {
        if (!nextById.has(id)) {
          batch.delete(doc(db, "users", uid, COLLECTIONS.products, id));
        }
      }

      await batch.commit();
    } catch (err) {
      console.error("[App:handleChangeProducts]", err);
      setSyncError(err?.message || "No se pudieron guardar los productos.");
    }
  };

  const handleMarkAllAlertsRead = async () => {
    try {
      setSyncError("");
      await markAllAlertsReadFs(uid, alerts);
    } catch (err) {
      console.error("[App:handleMarkAllAlertsRead]", err);
      setSyncError(err?.message || "No se pudieron marcar las alertas.");
    }
  };

  const currentUser = {
    uid,
    email: user.email,
    name: profile?.name || user.displayName || user.email,
    role: profile?.role || "admin",
  };

  const hasOpenOverlay =
    prospectModalOpen || policyModalOpen || appointmentModalOpen;

  const todayIso = new Date().toISOString().slice(0, 10);

  // ==========================================================================
  // 5. RENDER: SHELL, DRAWER Y MODALES
  // ==========================================================================
  return (
    <>
      {syncError && (
        <div className="crm-case-card case-urgent border-x-0 border-t-0 px-6 py-2.5 text-xs font-semibold">
          {syncError}
        </div>
      )}

      <CrmShell
        currentUser={currentUser}
        prospects={prospects}
        alerts={alerts}
        appointments={appointments}
        productsCount={products.length}
        activeView={activeView}
        onChangeView={setActiveView}
        onLogout={logout}
        onOpenNewProspect={() => {
          setEditingProspect(null);
          setProspectModalOpen(true);
        }}
        onSelectProspect={(p) => {
          if (!p?.id || p.name === "Nuevo Prospecto") {
            setEditingProspect(null);
            setProspectModalOpen(true);
          } else {
            setSelectedProspect(p);
          }
        }}
        onUpdateStage={handleUpdateStage}
        onArchiveProspect={handleArchiveProspect}
        onRestoreProspect={handleRestoreProspect}
        onDeleteProspect={handleDeleteProspect}
        onMarkAllAlertsRead={handleMarkAllAlertsRead}
        renderAgenda={() => (
          <AgendaView
            appointments={appointments}
            prospects={activeProspects}
            initialDate={todayIso}
            onAddAppointment={handleAddAppointment}
            onUpdateAppointment={handleUpdateAppointment}
            onDeleteAppointment={handleDeleteAppointment}
          />
        )}
        renderProducts={() => (
          <ProductsView
            products={products}
            onChangeProducts={handleChangeProducts}
          />
        )}
      />

      <ProspectDrawer
        prospect={selectedProspect}
        hasOpenOverlay={hasOpenOverlay}
        onClose={() => setSelectedProspect(null)}
        onSave={saveProspectFromDrawer}
        onUpdatePolicy={handleUpdatePoliciesInDrawer}
        onArchive={handleArchiveProspect}
        onOpenEditModal={(p) => {
          setEditingProspect(p);
          setProspectModalOpen(true);
        }}
        onOpenPolicyModal={() => setPolicyModalOpen(true)}
        onOpenSchedule={(p) => {
          setAppointmentClientName(p?.name || selectedProspect?.name || "");
          setAppointmentModalOpen(true);
        }}
      />

      <ProspectModal
        open={prospectModalOpen}
        initialProspect={editingProspect}
        onClose={() => {
          setProspectModalOpen(false);
          setEditingProspect(null);
        }}
        onSave={saveProspectFromModal}
      />

      <PolicyModal
        open={policyModalOpen}
        products={products}
        existingPolicies={selectedProspect?.policies || []}
        onClose={() => setPolicyModalOpen(false)}
        onAddPolicy={(pol) => updatePolicy(pol, "add")}
        onDeletePolicy={(id) => updatePolicy(id, "remove")}
      />

      <AppointmentModal
        open={appointmentModalOpen}
        appointments={appointments}
        prospects={activeProspects}
        initialClientName={appointmentClientName}
        initialDate={todayIso}
        onClose={() => setAppointmentModalOpen(false)}
        onSave={handleAddAppointment}
      />
    </>
  );
}

// ============================================================================
// 6. PUNTO DE ENTRADA CON AUTHGATE
// ============================================================================
export function App() {
  return (
    <AuthGate>
      {(authSession) => <CrmWorkspace {...authSession} />}
    </AuthGate>
  );
}

export default App;
