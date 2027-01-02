import { useState } from "react";

// ============================================================================
// 1. FORMULARIO DE ACCESO (PASO 1 DE 2)
// ============================================================================
export function LoginForm({ onSubmit, onForgotPassword, loading, error }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setLocalError("Completá correo electrónico y contraseña.");
      return;
    }
    setLocalError("");
    onSubmit?.({ email: email.trim(), password });
  };

  const activeError = localError || error;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
          PASO 1 DE 2 • ACCESO
        </p>
        <h2 className="text-text-main mt-1 text-2xl font-bold">
          Iniciar sesión
        </h2>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-email"
          className="block font-semibold text-slate-700"
        >
          Correo electrónico
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu-correo@dominio.com"
          className="crm-input bg-bg-surface focus:bg-bg-card w-full px-4 py-3"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="block font-semibold text-slate-700"
          >
            Contraseña
          </label>
          <button
            type="button"
            onClick={() => onForgotPassword?.(email)}
            className="text-accent cursor-pointer text-xs font-semibold hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Ingresá tu contraseña"
          className="crm-input bg-bg-surface focus:bg-bg-card w-full px-4 py-3"
        />
      </div>

      {activeError && (
        <div className="crm-case-card case-urgent rounded-xl px-4 py-2.5 text-xs font-semibold">
          {activeError}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="crm-btn-accent w-full justify-center py-3.5 disabled:opacity-60"
      >
        <span>
          {loading ? "Validando..." : "Continuar a Google Authenticator"}
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
