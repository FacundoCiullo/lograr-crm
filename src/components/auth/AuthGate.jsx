import { useEffect, useState } from "react";
import {
  subscribeAuth,
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
  logoutFirebase,
  ensureUserProfile,
} from "../../database/auth";
import { LoginForm } from "./LoginForm";
import { TotpStep } from "./TotpStep";

const TOTP_SESSION_PREFIX = "lograr_crm_totp_verified_";

function readTotpSession(uid) {
  if (!uid || typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(`${TOTP_SESSION_PREFIX}${uid}`) === "1";
  } catch {
    return false;
  }
}

function writeTotpSession(uid, verified) {
  if (!uid || typeof window === "undefined") return;
  try {
    const key = `${TOTP_SESSION_PREFIX}${uid}`;
    if (verified) {
      window.sessionStorage.setItem(key, "1");
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignorar restricciones de almacenamiento
  }
}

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

      // Conserva la verificación TOTP de esta pestaña/UID tras F5
      const alreadyVerified = readTotpSession(user.uid);
      setTotpVerified(alreadyVerified);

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
    const currentUid = firebaseUser?.uid;
    writeTotpSession(currentUid, false);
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
      const user = await loginWithEmail(email, password);
      if (user?.uid) writeTotpSession(user.uid, false);
      setTotpVerified(false);
    } catch {
      setError("Correo o contraseña incorrectos.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    setResetMessage("");
    try {
      const user = await loginWithGoogle();
      if (user?.uid) writeTotpSession(user.uid, false);
      setTotpVerified(false);
    } catch (err) {
      if (err?.code !== "auth/popup-closed-by-user") {
        setError("No se pudo iniciar sesión con Google.");
      }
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
      writeTotpSession(firebaseUser.uid, true);
      setTotpVerified(true);
    } catch (err) {
      setError(err?.message || "Código TOTP inválido.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    const currentUid = firebaseUser?.uid;
    writeTotpSession(currentUid, false);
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

  const googleProviderData = Array.isArray(firebaseUser?.providerData)
    ? firebaseUser.providerData.find((p) => p?.providerId === "google.com")
    : null;

  const mergedUser = firebaseUser
    ? {
        ...firebaseUser,
        displayName:
          profile?.displayName ||
          profile?.name ||
          firebaseUser.displayName ||
          googleProviderData?.displayName ||
          "",
        photoURL:
          profile?.photoURL ||
          firebaseUser.photoURL ||
          googleProviderData?.photoURL ||
          "",
      }
    : null;

  if (firebaseUser && totpVerified) {
    return children({
      user: mergedUser,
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
            <div className="space-y-4">
              <LoginForm
                onSubmit={handleLogin}
                onForgotPassword={handleForgotPassword}
                loading={loading}
                error={error}
              />

              <div className="relative py-1">
                <div className="border-border border-t" />
                <span className="bg-bg-card text-text-muted absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2.5 text-[11px] font-semibold uppercase">
                  o
                </span>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="border-border bg-bg-main hover:bg-bg-surface text-navy-ink flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-9.37z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.11C3.25 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.27A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4.01-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.7 1.27 6.62l4.01 3.11c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                Continuar con Google
              </button>
            </div>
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
