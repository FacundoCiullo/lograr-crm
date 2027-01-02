import { useState } from "react";

const DEMO_ACCOUNTS = [
  {
    id: "luciana",
    label: "Asesor 1 (Azul)",
    name: "Luciana Nieva",
    email: "luciana@lnfinanzas.com.ar",
    accentClass: "text-accent",
    totpDemo: "482910",
  },
  {
    id: "valeria",
    label: "Asesor 2 (Verde)",
    name: "Valeria Gómez",
    email: "valeria@lnfinanzas.com.ar",
    accentClass: "text-accent-emerald",
    totpDemo: "739104",
  },
];

export function AuthScreen({ onAuthenticated }) {
  const [step, setStep] = useState(1); // 1 = Login, 2 = TOTP
  const [email, setEmail] = useState("luciana@lnfinanzas.com.ar");
  const [password, setPassword] = useState("••••••••");
  const [activeAccount, setActiveAccount] = useState(DEMO_ACCOUNTS[0]);
  const [totpCode, setTotpCode] = useState("");
  const [error, setError] = useState("");

  const handleSelectQuickAccount = (account) => {
    setActiveAccount(account);
    setEmail(account.email);
    setPassword("••••••••");
    setError("");
  };

  const handleStep1Submit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Ingresá un correo electrónico.");
      return;
    }
    const matched =
      DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase()
      ) || {
        id: "custom",
        label: "Asesora",
        name: email.split("@")[0],
        email: email.trim(),
        accentClass: "text-accent",
        totpDemo: "482910",
      };
    setActiveAccount(matched);
    setTotpCode("");
    setError("");
    setStep(2);
  };

  const handleAutofillTotp = () => {
    setTotpCode(activeAccount.totpDemo);
    setError("");
  };

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    const cleaned = totpCode.replace(/\s+/g, "");
    if (cleaned.length !== 6) {
      setError("Ingresá los 6 dígitos del código.");
      return;
    }
    if (cleaned !== activeAccount.totpDemo) {
      setError(`Código inválido. En modo demo usá: ${activeAccount.totpDemo}`);
      return;
    }
    setError("");
    onAuthenticated(activeAccount);
  };

  return (
    <div className="bg-bg-main flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="bg-bg-card grid w-full max-w-[920px] overflow-hidden rounded-[22px] shadow-[0_20px_50px_rgba(15,23,42,0.12)] md:grid-cols-[380px_1fr]">
        {/* Panel Izquierdo (Común a ambos pasos) */}
        <aside className="bg-navy-header flex flex-col justify-between p-8 text-white sm:p-10">
          <div>
            <div className="bg-accent mb-7 flex h-12 w-12 items-center justify-center rounded-2xl shadow-md">
              {/* Ícono de edificio/banco */}
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 21h18M4 18h16M6 18v-7m4 7v-7m4 7v-7m4 7v-7M3 10l9-6 9 6H3z"
                />
              </svg>
            </div>

            <p className="text-accent-sky text-xs font-bold tracking-[0.14em] uppercase">
              CODE FOX LAB • DEMO
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
              LN CRM Finanzas
            </h1>
            <p className="mt-4 leading-relaxed text-slate-300">
              Acceso aislado por asesora con doble verificación (Google
              Authenticator TOTP), planes por etapa, seguros y agenda diaria.
            </p>
          </div>

          <div className="mt-12 border-t border-white/10 pt-6">
            <h2 className="text-white">Carteras 100% separadas</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Cada administradora ve solo sus clientes, pólizas, alertas y
              turnos.
            </p>
          </div>
        </aside>

        {/* Panel Derecho */}
        <main className="flex flex-col justify-center p-8 sm:p-10 md:p-12">
          {step === 1 ? (
            /* PASO 1: Iniciar sesión */
            <form onSubmit={handleStep1Submit} className="space-y-5">
              <div>
                <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
                  PASO 1 DE 2 • ACCESO
                </p>
                <h2 className="text-text-main mt-1 text-2xl font-bold">
                  Iniciar sesión
                </h2>
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-700">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="asesora@lnfinanzas.com.ar"
                  className="crm-input focus:bg-bg-card w-full bg-slate-100 px-4 py-3"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-700">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="crm-input focus:bg-bg-card w-full bg-slate-100 px-4 py-3"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-600">{error}</p>
              )}

              <button
                type="submit"
                className="bg-accent hover:bg-accent-hover flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition"
              >
                <span>Continuar a Google Authenticator</span>
                <span aria-hidden="true">→</span>
              </button>

              <div className="border-border border-t pt-5">
                <p className="text-accent mb-3 text-center text-xs font-semibold">
                  Acceso rápido demo (carteras 100% separadas)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const isSelected = activeAccount.id === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleSelectQuickAccount(acc)}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-accent bg-sky-50/40"
                            : "border-border bg-bg-card hover:border-border-input"
                        }`}
                      >
                        <p className="text-text-main text-xs font-bold">
                          {acc.label}
                        </p>
                        <p className={`mt-0.5 text-xs font-medium ${acc.accentClass}`}>
                          {acc.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          ) : (
            /* PASO 2: Verificación TOTP */
            <form onSubmit={handleVerifySubmit} className="space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
                    PASO 2 DE 2 • VERIFICACIÓN TOTP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                  className="text-navy-ink cursor-pointer text-xs font-semibold hover:underline"
                >
                  Cambiar cuenta
                </button>
              </div>

              {/* Tarjeta Google Authenticator */}
              <div className="border-border flex items-center justify-between gap-3 rounded-2xl border bg-slate-50/70 p-4">
                <div className="flex items-center gap-3.5">
                  <div className="border-border bg-bg-card flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-xs">
                    {/* Ícono QR */}
                    <svg
                      className="h-7 w-7 text-slate-800"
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
                    <p className="text-text-main font-bold">
                      Google Authenticator
                    </p>
                    <p className="text-accent truncate text-xs font-medium">
                      {activeAccount.email}
                    </p>
                    <p className="text-text-muted mt-0.5 text-xs">
                      Código demo:{" "}
                      <span className="text-accent font-mono font-bold">
                        {activeAccount.totpDemo}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAutofillTotp}
                  className="border-border bg-bg-card text-accent hover:border-accent shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold shadow-xs transition hover:bg-sky-50"
                >
                  Autocompletar
                </button>
              </div>

              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  Código de 6 dígitos
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => {
                    const onlyDigits = e.target.value.replace(/\D/g, "");
                    setTotpCode(onlyDigits);
                    setError("");
                  }}
                  placeholder="• • • • • •"
                  className="crm-input focus:bg-bg-card w-full bg-slate-100 px-4 py-3.5 text-center font-mono text-lg font-bold tracking-[0.5em]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-600">{error}</p>
              )}

              <button
                type="submit"
                className="bg-navy-header flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1a2d47]"
              >
                <svg
                  className="h-4 w-4 text-slate-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                  />
                </svg>
                <span>Verificar e Ingresar al CRM</span>
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
