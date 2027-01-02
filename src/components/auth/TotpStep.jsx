import { useEffect, useState } from "react";

// ============================================================================
// 1. VERIFICACIÓN GOOGLE AUTHENTICATOR (PASO 2 DE 2)
// ============================================================================
export function TotpStep({ email, onBack, onVerify, loading, error }) {
  const [code, setCode] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onBack?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onBack]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, "");
    if (cleaned.length !== 6) return;
    onVerify?.(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
            PASO 2 DE 2 • VERIFICACIÓN TOTP
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-navy-ink cursor-pointer text-xs font-semibold hover:underline"
        >
          Cambiar cuenta
        </button>
      </div>

      <div className="crm-surface bg-bg-surface/70 flex items-center gap-3.5 rounded-2xl border p-4">
        <div className="crm-surface flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border">
          <svg
            className="text-navy-ink h-7 w-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 3h6v6H3V3zm12 0h6v6h-6V3zM3 15h6v6H3v-6zm10 0h2v2h-2v-2zm4 0h4v2h-4v-2zm-4 4h2v2h-2v-2zm4 0h2v2h-2v-2zm2-2h2v4h-2v-4z"
            />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="text-text-main font-bold">Google Authenticator</p>
          <p className="text-accent truncate text-xs font-medium">{email}</p>
          <p className="text-text-muted mt-0.5 text-xs">
            Abrí la app en tu celular e ingresá el código vigente.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="totp-code-input"
          className="block font-semibold text-slate-700"
        >
          Código de 6 dígitos
        </label>
        <input
          id="totp-code-input"
          type="text"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          placeholder="• • • • • •"
          className="crm-input bg-bg-surface focus:bg-bg-card crm-tabular w-full px-4 py-3.5 text-center font-mono text-lg font-bold tracking-[0.5em]"
        />
      </div>

      {error && (
        <div className="crm-case-card case-urgent rounded-xl px-4 py-2.5 text-xs font-semibold">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="bg-navy-header hover:bg-navy-pill flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition disabled:opacity-60"
      >
        <span>{loading ? "Verificando..." : "Verificar e Ingresar al CRM"}</span>
      </button>
    </form>
  );
}
