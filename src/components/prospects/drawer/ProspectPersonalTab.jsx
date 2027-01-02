import { formatDate } from "./prospectDrawerHelpers";

export function ProspectPersonalTab({
  prospect,
  social,
  copiedField,
  onCopyValue,
  onChangeSocial,
}) {
  return (
    <div className="crm-surface space-y-4 rounded-2xl border p-4">
      <h3 className="crm-label-micro text-navy-ink">
        Datos personales y contacto
      </h3>

      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        {[
          { key: "dni", label: "DNI / CUIL", val: prospect.dniCuil },
          { key: "phone", label: "Teléfono", val: prospect.phone },
          { key: "email", label: "Correo", val: prospect.email },
          {
            key: "birth",
            label: "Fecha de nacimiento",
            val: formatDate(social.birthDate),
          },
        ].map((row) => (
          <div
            key={row.key}
            className="border-border bg-bg-main flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="crm-label-micro">{row.label}</p>
              <p className="text-navy-ink truncate font-semibold">
                {row.val || "—"}
              </p>
            </div>
            {row.val && row.val !== "—" && (
              <button
                type="button"
                onClick={() => onCopyValue(row.key, row.val)}
                className="border-border text-accent shrink-0 cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold"
              >
                {copiedField === row.key ? "Copiado" : "Copiar"}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          { id: "ig", key: "instagram", label: "Instagram", ph: "@usuario" },
          { id: "li", key: "linkedin", label: "LinkedIn", ph: "URL o usuario" },
          { id: "fb", key: "facebook", label: "Facebook", ph: "URL o perfil" },
          { id: "web", key: "website", label: "Sitio web", ph: "https://..." },
        ].map((field) => (
          <div key={field.id}>
            <label htmlFor={field.id} className="crm-label-micro mb-1 block">
              {field.label}
            </label>
            <input
              id={field.id}
              type="text"
              value={social[field.key]}
              onChange={(e) => onChangeSocial(field.key, e.target.value)}
              placeholder={field.ph}
              className="crm-input bg-bg-main w-full text-xs"
            />
          </div>
        ))}

        <div>
          <label htmlFor="soc-birth" className="crm-label-micro mb-1 block">
            Nacimiento (edición)
          </label>
          <input
            id="soc-birth"
            type="date"
            value={social.birthDate}
            onChange={(e) => onChangeSocial("birthDate", e.target.value)}
            className="crm-input bg-bg-main w-full text-xs"
          />
        </div>

        <div>
          <label htmlFor="soc-pet" className="crm-label-micro mb-1 block">
            Mascota / detalle
          </label>
          <input
            id="soc-pet"
            type="text"
            value={social.pet}
            onChange={(e) => onChangeSocial("pet", e.target.value)}
            placeholder="Ej. Perro, gato..."
            className="crm-input bg-bg-main w-full text-xs"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="soc-fam" className="crm-label-micro mb-1 block">
            Notas familiares
          </label>
          <textarea
            id="soc-fam"
            rows={2}
            value={social.familyNotes}
            onChange={(e) => onChangeSocial("familyNotes", e.target.value)}
            className="crm-input bg-bg-main w-full text-xs"
          />
        </div>
      </div>
    </div>
  );
}
