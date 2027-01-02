import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

export const subscribeAuth = (callback) => onAuthStateChanged(auth, callback);

export function getCurrentUid() {
  return auth.currentUser?.uid || null;
}

export async function loginWithEmail(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export function requestPasswordReset(email) {
  return sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export function logoutFirebase() {
  return signOut(auth);
}

export async function ensureUserProfile(user) {
  if (!user?.uid) {
    throw new Error("Sesión inválida: falta uid del usuario.");
  }

  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    const profile = {
      email: user.email || "",
      name: user.displayName || user.email?.split("@")[0] || "Asesora",
      role: "admin",
      totpEnabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile, { merge: true });
    return profile;
  }

  const existing = snap.data();
  await setDoc(
    ref,
    {
      email: user.email || existing.email || "",
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return existing;
}
