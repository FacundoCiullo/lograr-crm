import { useEffect, useState } from "react";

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

  if (!open) return null;

  const isEditing = Boolean(initialProspect?.id);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const amount = Number(String(form.amountUsd).replace(/[^\d.]/g, "")) || 0;
    onSave?.({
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
      policiesCount: initialProspect?.policies?.length || initialProspect?.policiesCount || 0,
      steps: initialProspect?.steps || [],
      social: initialProspect?.social || {},
    });
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0f1c2e]">
            {isEditing ? "Editar prospecto" : "Nuevo prospecto"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Nombre y apellido"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
            placeholder="Grupo familiar (ej. Familia Pérez)"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.dniCuil}
            onChange={(e) => setForm((f) => ({ ...f, dniCuil: e.target.value }))}
            placeholder="DNI / CUIL"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.profession}
            onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))}
            placeholder="Profesión / Rubro"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="Teléfono (+549...)"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="Correo electrónico"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            placeholder="Dirección (calle, altura, barrio)"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
          <input
            value={form.amountUsd}
            onChange={(e) => setForm((f) => ({ ...f, amountUsd: e.target.value }))}
            placeholder="Capital / Aporte USD"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          />
        </div>

        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="Notas iniciales"
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
        />

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-[#0082c8] px-5 py-2 text-xs font-bold text-white hover:bg-[#006da8]"
          >
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}
