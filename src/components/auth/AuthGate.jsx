import { useEffect, useState } from "react";
import {
  subscribeAuth,
  loginWithEmail,
  requestPasswordReset,
  logoutFirebase,
  ensureUserProfile,
} from "../../database/auth";
import { LoginForm } from "./LoginForm";
import { TotpStep } from "./TotpStep";

// ============================================================================
// 1. VERIFICACIÓN TOTP EN SERVIDOR
// ============================================================================
async function verifyTotpWithBackend(idToken, code) {
  const endpoint = import.meta.env.VITE_TOTP_VERIFY_URL;
  if (!endpoint) {
    throw new Error(
      "Configurá VITE_TOTP_VERIFY_URL para validar Google Authenticator en el servidor."
    );
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ code }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.valid === false) {
    throw new Error(data?.message || "Código TOTP inválido.");
  }
  return data;
}

export function AuthGate({ children }) {
  // ==========================================================================
  // 2. ESTADO Y SUSCRIPCIÓN A FIREBASE AUTH
  // ==========================================================================
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [totpVerified, setTotpVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  useEffect(() => {
    let active = true;
    const safetyTimer = setTimeout(() => {
      if (active) setAuthReady(true);
    }, 5000);

    // Fuerza arrancar siempre en el Paso 1 al entrar o recargar la página
    logoutFirebase().catch(() => {});

    const unsub = subscribeAuth(async (user) => {
      if (!active) return;
      setFirebaseUser(user || null);

      if (!user) {
        setProfile(null);
        setTotpVerified(false);
        setAuthReady(true);
        clearTimeout(safetyTimer);
        return;
      }

      // Al iniciar sesión con correo/contraseña siempre exige el Paso 2
      setTotpVerified(false);

      try {
        const prof = await ensureUserProfile(user);
        if (!active) return;
        setProfile(prof || null);
        setError("");
      } catch (err) {
        console.error("[AuthGate:ensureUserProfile]", err);
        if (!active) return;
        setError(
          err?.message ||
            "No se pudo verificar el perfil en Firestore. Revisá las reglas de seguridad."
        );
      } finally {
        if (active) setAuthReady(true);
        clearTimeout(safetyTimer);
      }
    });

    return () => {
      active = false;
      clearTimeout(safetyTimer);
      if (typeof unsub === "function") unsub();
    };
  }, []);

  // ==========================================================================
  // 3. HANDLERS DE SESIÓN, RECUPERACIÓN Y TOTP
  // ==========================================================================
  const handleLogout = async () => {
    setTotpVerified(false);
    setProfile(null);
    setFirebaseUser(null);
    setError("");
    setResetMessage("");
    await logoutFirebase();
  };

  const handleLogin = async ({ email, password }) => {
    setLoading(true);
    setError("");
    setResetMessage("");
    try {
      await loginWithEmail(email, password);
      setTotpVerified(false);
    } catch {
      setError("Correo o contraseña incorrectos.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (emailInput) => {
    const target = (emailInput || "").trim();
    if (!target) {
      setError("Escribí primero tu correo electrónico para enviarte el enlace.");
      return;
    }
    setLoading(true);
    setError("");
    setResetMessage("");
    try {
      await requestPasswordReset(target);
      setResetMessage(
        `Te enviamos un correo a ${target} para restablecer tu contraseña.`
      );
    } catch {
      setError("No se pudo enviar el correo de recuperación.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTotp = async (code) => {
    if (!firebaseUser) return;
    setLoading(true);
    setError("");
    try {
      const token = await firebaseUser.getIdToken(true);
      await verifyTotpWithBackend(token, code);
      setTotpVerified(true);
    } catch (err) {
      setError(err?.message || "Código TOTP inválido.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    setTotpVerified(false);
    setProfile(null);
    setFirebaseUser(null);
    setError("");
    try {
      await logoutFirebase();
    } catch {
      setError("No se pudo cerrar la sesión anterior.");
    }
  };

  // ==========================================================================
  // 4. GUARDAS DE CARGA Y SESIÓN VERIFICADA
  // ==========================================================================
  if (!authReady) {
    return (
      <div className="bg-bg-main text-text-muted flex min-h-screen items-center justify-center text-sm font-medium">
        Verificando sesión...
      </div>
    );
  }

  if (firebaseUser && totpVerified) {
    return children({
      user: firebaseUser,
      profile,
      logout: handleLogout,
    });
  }

  // ==========================================================================
  // 5. LAYOUT DE ACCESO (SIDEBAR + LOGIN / TOTP)
  // ==========================================================================
  return (
    <div className="bg-bg-main flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="bg-bg-card grid w-full max-w-[920px] overflow-hidden rounded-[22px] shadow-[0_20px_50px_rgba(15,23,42,0.12)] md:grid-cols-[380px_1fr]">
        <aside className="bg-navy-header flex flex-col justify-between p-8 text-white sm:p-10">
          <div>
            <div className="from-accent to-primary mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br shadow-[0_8px_20px_rgba(0,130,200,0.35)]">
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
              CODE FOX LAB • LOGRAR CRM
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

        <main className="flex flex-col justify-center p-8 sm:p-10 md:p-12">
          {resetMessage && (
            <div className="crm-case-card case-success mb-4 rounded-xl px-4 py-3 text-xs font-semibold">
              {resetMessage}
            </div>
          )}

          {!firebaseUser ? (
            <LoginForm
              onSubmit={handleLogin}
              onForgotPassword={handleForgotPassword}
              loading={loading}
              error={error}
            />
          ) : (
            <TotpStep
              email={firebaseUser.email}
              onBack={handleBackToLogin}
              onVerify={handleVerifyTotp}
              loading={loading}
              error={error}
            />
          )}
        </main>
      </div>
    </div>
  );
}
