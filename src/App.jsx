import { useEffect, useState } from "react";
import { AuthScreen } from "./components/AuthScreen";
import { CrmShell } from "./components/CrmShell";
import { AgendaView } from "./components/AgendaView";
import { ProductsView } from "./components/ProductsView";
import { ProspectDrawer } from "./components/ProspectDrawer";
import { ProspectModal } from "./components/ProspectModal";
import { PolicyModal } from "./components/PolicyModal";
import {
  loadInitialState,
  resetLocalState,
  saveLocalState,
  togglePolicyOnProspect,
  upsertProspect,
} from "./services/dataSource";
import "./styles/tokens.css";

export function App() {
  const [session] = useState(() => loadInitialState());
  const [currentUser, setCurrentUser] = useState(null);
  const [activeView, setActiveView] = useState("prospects");

  const [prospects, setProspects] = useState(session.prospects);
  const [alerts, setAlerts] = useState(session.alerts);
  const [appointments, setAppointments] = useState(session.appointments);
  const [products, setProducts] = useState(session.products);

  const [selectedProspect, setSelectedProspect] = useState(null);
  const [editingProspect, setEditingProspect] = useState(null);
  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  useEffect(() => {
    saveLocalState({ prospects, alerts, appointments, products });
  }, [prospects, alerts, appointments, products]);

  if (!currentUser) return <AuthScreen onAuthenticated={setCurrentUser} />;

  const activeProspects = prospects.filter((p) => !p.archived);

  const saveProspect = (updated) => {
    setProspects((prev) => upsertProspect(prev, updated));
    setSelectedProspect(null);
    setEditingProspect(null);
    setProspectModalOpen(false);
  };

  const updatePolicy = (policyOrId, mode) => {
    const updated = togglePolicyOnProspect(selectedProspect, policyOrId, mode);
    if (!updated) return;
    setProspects((prev) => upsertProspect(prev, updated));
    setSelectedProspect(updated);
  };

  const resetDemo = () => {
    const fresh = resetLocalState();
    setProspects(fresh.prospects);
    setAlerts(fresh.alerts);
    setAppointments(fresh.appointments);
    setProducts(fresh.products);
    setSelectedProspect(null);
  };

  return (
    <>
      <CrmShell
        currentUser={currentUser}
        prospects={activeProspects}
        alerts={alerts}
        appointments={appointments}
        productsCount={products.length}
        activeView={activeView}
        onChangeView={setActiveView}
        onLogout={() => setCurrentUser(null)}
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
        onUpdateStage={(id, stage) => {
          setProspects((prev) => prev.map((p) => (p.id === id ? { ...p, stage } : p)));
          setSelectedProspect((prev) => (prev?.id === id ? { ...prev, stage } : prev));
        }}
        onDeleteProspect={(id) => {
          setProspects((prev) => prev.filter((p) => p.id !== id));
          setSelectedProspect((prev) => (prev?.id === id ? null : prev));
        }}
        onMarkAllAlertsRead={() => setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))}
        onResetDemo={resetDemo}
        renderAgenda={() => (
          <AgendaView
            appointments={appointments}
            prospects={activeProspects}
            onAddAppointment={(appt) => setAppointments((prev) => [...prev, appt])}
            onDeleteAppointment={(id) =>
              setAppointments((prev) => prev.filter((a) => a.id !== id))
            }
          />
        )}
        renderProducts={() => <ProductsView products={products} onChangeProducts={setProducts} />}
      />

      <ProspectDrawer
        prospect={selectedProspect}
        onClose={() => setSelectedProspect(null)}
        onSave={saveProspect}
        onArchive={(id) => {
          setProspects((prev) => prev.map((p) => (p.id === id ? { ...p, archived: true } : p)));
          setSelectedProspect(null);
        }}
        onDelete={(id) => {
          setProspects((prev) => prev.filter((p) => p.id !== id));
          setSelectedProspect((prev) => (prev?.id === id ? null : prev));
        }}
        onOpenEditModal={(p) => {
          setEditingProspect(p);
          setProspectModalOpen(true);
        }}
        onOpenPolicyModal={() => setPolicyModalOpen(true)}
        onOpenSchedule={() => setActiveView("agenda")}
      />

      <ProspectModal
        open={prospectModalOpen}
        initialProspect={editingProspect}
        onClose={() => {
          setProspectModalOpen(false);
          setEditingProspect(null);
        }}
        onSave={saveProspect}
      />

      <PolicyModal
        open={policyModalOpen}
        products={products}
        existingPolicies={selectedProspect?.policies || []}
        onClose={() => setPolicyModalOpen(false)}
        onAddPolicy={(pol) => updatePolicy(pol, "add")}
        onDeletePolicy={(id) => updatePolicy(id, "remove")}
      />
    </>
  );
}

export default App;
