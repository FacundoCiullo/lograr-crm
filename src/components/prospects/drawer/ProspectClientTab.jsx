import { CrmIcon } from "../../ui/CrmIcon";
import {
  ALL_STAGES,
  PRIORITIES,
  formatArs,
  formatDate,
  getPolicyAmountArs,
  getPolicyExpiryBadge,
} from "./prospectDrawerHelpers";

export function ProspectClientTab({
  stage,
  priority,
  notes,
  policiesState,
  totalPremiumArs,
  editingPolicyId,
  policyDraft,
  onChangeStage,
  onChangePriority,
  onChangeNotes,
  onOpenPolicyModal,
  onStartEditPolicy,
  onCancelEditPolicy,
  onChangePolicyDraft,
  onSavePolicyEdit,
  onRenewPolicy,
}) {
  return (
    <>
      <div className="crm-surface grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="drawer-stage" className="crm-label-micro mb-1 block">
            Etapa actual
          </label>
          <select
            id="drawer-stage"
            value={stage}
            onChange={(e) => onChangeStage(e.target.value)}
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
          <label htmlFor="drawer-priority" className="crm-label-micro mb-1 block">
            Prioridad
          </label>
          <select
            id="drawer-priority"
            value={priority}
            onChange={(e) => onChangePriority(e.target.value)}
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
          <label htmlFor="drawer-notes" className="crm-label-micro mb-1 block">
            Notas del caso
          </label>
          <textarea
            id="drawer-notes"
            rows={2}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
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
                          isEditing ? onCancelEditPolicy() : onStartEditPolicy(pol)
                        }
                        className="border-border bg-bg-card text-accent hover:bg-sky-50 inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition"
                      >
                        <CrmIcon name="edit" className="h-3 w-3" />
                        {isEditing ? "Cancelar" : "Editar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRenewPolicy(pol.id)}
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
                              onChangePolicyDraft({
                                ...policyDraft,
                                premiumArs: e.target.value,
                              })
                            }
                            className="crm-input w-full text-xs"
                          />
                        </div>
                        <div>
                          <label className="crm-label-micro mb-1 block">
                            Fecha de alta
                          </label>
                          <input
                            type="date"
                            value={policyDraft.startDate}
                            onChange={(e) =>
                              onChangePolicyDraft({
                                ...policyDraft,
                                startDate: e.target.value,
                              })
                            }
                            className="crm-input w-full text-xs"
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
                              onChangePolicyDraft({
                                ...policyDraft,
                                expiresAt: e.target.value,
                              })
                            }
                            className="crm-input w-full text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={onCancelEditPolicy}
                          className="border-border text-text-muted cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => onSavePolicyEdit(pol.id)}
                          className="crm-btn-accent cursor-pointer rounded-lg px-3 py-1 text-xs"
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
  );
}
