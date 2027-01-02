import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// ============================================================================
// 1. SUSCRIPCIÓN Y SESIÓN ACTUAL
// ============================================================================
export const subscribeAuth = (callback) => onAuthStateChanged(auth, callback);

export function getCurrentUid() {
  return auth.currentUser?.uid || null;
}

// ============================================================================
// 2. ACCIONES DE AUTENTICACIÓN
// ============================================================================
export async function loginWithEmail(email, password) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function loginWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export function requestPasswordReset(email) {
  return sendPasswordResetEmail(auth, String(email || "").trim().toLowerCase());
}

export function logoutFirebase() {
  return signOut(auth);
}

// ============================================================================
// 3. PERFIL DE USUARIO EN FIRESTORE
// ============================================================================
function extractProviderIdentity(user) {
  const providers = Array.isArray(user?.providerData) ? user.providerData : [];
  const googleEntry = providers.find((p) => p?.providerId === "google.com") || null;

  const displayName =
    user?.displayName ||
    googleEntry?.displayName ||
    "";

  const photoURL =
    user?.photoURL ||
    googleEntry?.photoURL ||
    "";

  return { displayName, photoURL };
}

export async function ensureUserProfile(user) {
  if (!user?.uid) {
    throw new Error("Sesión inválida: falta uid del usuario.");
  }

  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? snap.data() || {} : {};
  const providerIdentity = extractProviderIdentity(user);

  const resolvedDisplayName =
    providerIdentity.displayName ||
    existing.displayName ||
    existing.name ||
    "";

  const resolvedPhotoURL =
    providerIdentity.photoURL ||
    existing.photoURL ||
    "";

  const email = user.email || existing.email || "";

  if (!snap.exists()) {
    const profile = {
      email,
      name: resolvedDisplayName || email.split("@")[0] || "Asesora",
      displayName: resolvedDisplayName,
      photoURL: resolvedPhotoURL,
      role: "admin",
      totpEnabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile, { merge: true });
    return { id: user.uid, ...profile };
  }

  const patch = {
    email,
    ...(resolvedDisplayName
      ? {
          displayName: resolvedDisplayName,
          name: existing.name || resolvedDisplayName,
        }
      : {}),
    ...(resolvedPhotoURL ? { photoURL: resolvedPhotoURL } : {}),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, patch, { merge: true });

  return {
    id: user.uid,
    ...existing,
    ...patch,
  };
}
