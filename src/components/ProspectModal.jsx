import { useEffect, useRef, useState } from "react";

const EMPTY_FORM = {
  name: "",
  company: "",
  dniCuil: "",
  profession: "",
  phone: "",
  email: "",
  address: "",
  amountUsd: "",
  notes: "",
};

export function ProspectModal({ open, initialProspect, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const backdropMouseDownRef = useRef(false);

  const isEditing = Boolean(initialProspect?.id);

  useEffect(() => {
    if (!open) return;
    if (initialProspect?.id) {
      setForm({
        name: initialProspect.name || "",
        company: initialProspect.company || "",
        dniCuil: initialProspect.dniCuil || "",
        profession: initialProspect.profession || "",
        phone: initialProspect.phone || "",
        email: initialProspect.email || "",
        address: initialProspect.address || "",
        amountUsd: initialProspect.amountUsd ? String(initialProspect.amountUsd) : "",
        notes: initialProspect.notes || "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialProspect]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const amount = Number(String(form.amountUsd).replace(/[^\d.]/g, "")) || 0;
    const payload = {
      ...(initialProspect || {}),
      id: initialProspect?.id || `p-${Date.now()}`,
      name: form.name.trim(),
      company: form.company.trim() || "Familia / Empresa",
      dniCuil: form.dniCuil.trim(),
      profession: form.profession.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      amountUsd: amount,
      notes: form.notes.trim(),
      stage: initialProspect?.stage || "Contactar prospecto",
      priority: initialProspect?.priority || "Media",
      policies: initialProspect?.policies || [],
      policiesCount:
        initialProspect?.policies?.length || initialProspect?.policiesCount || 0,
      steps: initialProspect?.steps || [],
      social: initialProspect?.social || {},
    };

    void onSave?.(payload);
    onClose?.();
  };

  return (
    <div
      onMouseDown={(e) => {
        if (!isEditing) return;
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (!isEditing) return;
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose?.();
        }
        backdropMouseDownRef.current = false;
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4"
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="crm-surface w-full max-w-xl space-y-3.5 rounded-2xl border p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3>{isEditing ? "Editar prospecto" : "Nuevo prospecto"}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="text-text-muted hover:text-navy-ink cursor-pointer rounded-lg px-2 py-1 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="prospect-name" className="crm-label-micro mb-1 block">
              Nombre y apellido
            </label>
            <input
              id="prospect-name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ej. María González"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-company" className="crm-label-micro mb-1 block">
              Grupo familiar / Empresa
            </label>
            <input
              id="prospect-company"
              value={form.company}
              onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              placeholder="Ej. Familia Pérez"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-dni-cuil" className="crm-label-micro mb-1 block">
              DNI / CUIL
            </label>
            <input
              id="prospect-dni-cuil"
              value={form.dniCuil}
              onChange={(e) => setForm((f) => ({ ...f, dniCuil: e.target.value }))}
              placeholder="Ej. 20-34567890-1"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-profession" className="crm-label-micro mb-1 block">
              Profesión / Rubro
            </label>
            <input
              id="prospect-profession"
              value={form.profession}
              onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))}
              placeholder="Ej. Contadora / Comercio"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-phone" className="crm-label-micro mb-1 block">
              Teléfono
            </label>
            <input
              id="prospect-phone"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+549..."
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-email" className="crm-label-micro mb-1 block">
              Correo electrónico
            </label>
            <input
              id="prospect-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="nombre@correo.com"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-address" className="crm-label-micro mb-1 block">
              Dirección
            </label>
            <input
              id="prospect-address"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Calle, altura, barrio"
              className="crm-input w-full"
            />
          </div>

          <div>
            <label htmlFor="prospect-amount" className="crm-label-micro mb-1 block">
              Capital / Aporte USD
            </label>
            <input
              id="prospect-amount"
              value={form.amountUsd}
              onChange={(e) => setForm((f) => ({ ...f, amountUsd: e.target.value }))}
              placeholder="Ej. 5000"
              className="crm-input w-full"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prospect-notes" className="crm-label-micro mb-1 block">
            Notas iniciales
          </label>
          <textarea
            id="prospect-notes"
            rows={3}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Detalle de la consulta o seguimiento"
            className="crm-input w-full"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="border-border text-text-main hover:bg-bg-main cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold"
          >
            Cancelar
          </button>
          <button type="submit" className="crm-btn-accent px-5 py-2 text-xs">
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}
