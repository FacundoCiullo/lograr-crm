import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../database/firebase";

export const COLLECTIONS = {
  prospects: "prospects",
  alerts: "alerts",
  appointments: "appointments",
  products: "products",
};

const userCol = (uid, name) => collection(db, "users", uid, name);

export function stripUndefined(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item));
  }
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, stripUndefined(v)])
    );
  }
  return value;
}

function assertUid(uid) {
  if (!uid || typeof uid !== "string") {
    throw new Error("Sesión de usuario inválida (uid faltante).");
  }
}

export function subscribeUserCollection(uid, name, onData, onError) {
  if (!uid) {
    onData?.([]);
    return () => {};
  }

  return onSnapshot(
    userCol(uid, name),
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData?.(rows);
    },
    (err) => {
      console.error(`[Firestore:users/${uid}/${name}]`, err);
      onError?.(err);
    }
  );
}

export async function upsertItem(uid, name, item) {
  assertUid(uid);
  const id = item?.id || doc(userCol(uid, name)).id;
  const payload = stripUndefined({
    ...item,
    id,
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, "users", uid, name, id), payload, { merge: true });
  return id;
}

export async function patchItem(uid, name, id, patch) {
  assertUid(uid);
  if (!id) throw new Error("ID de documento faltante para actualizar.");
  const payload = stripUndefined({
    ...patch,
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "users", uid, name, id), payload);
}

export async function removeItem(uid, name, id) {
  assertUid(uid);
  if (!id) throw new Error("ID de documento faltante para eliminar.");
  await deleteDoc(doc(db, "users", uid, name, id));
}

export async function markAllAlertsReadFs(uid, alerts) {
  assertUid(uid);
  const unread = (Array.isArray(alerts) ? alerts : []).filter((a) => !a.read);
  if (unread.length === 0) return;

  const batch = writeBatch(db);
  unread.forEach((a) =>
    batch.update(doc(db, "users", uid, COLLECTIONS.alerts, a.id), {
      read: true,
      updatedAt: serverTimestamp(),
    })
  );
  await batch.commit();
}

export async function seedProductsIfEmpty(uid, initialCatalog = []) {
  assertUid(uid);
  if (!Array.isArray(initialCatalog) || initialCatalog.length === 0) return;

  const snap = await getDocs(userCol(uid, COLLECTIONS.products));
  if (!snap.empty) return;

  const batch = writeBatch(db);
  initialCatalog.forEach((item, idx) => {
    const id = item.id || `pr-${Date.now()}-${idx}`;
    batch.set(
      doc(db, "users", uid, COLLECTIONS.products, id),
      stripUndefined({
        ...item,
        id,
        active: item.active !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });
  await batch.commit();
}

export function togglePolicyOnProspect(prospect, policyOrId, mode) {
  if (!prospect) return null;
  const current = Array.isArray(prospect.policies) ? prospect.policies : [];
  const nextPolicies =
    mode === "remove"
      ? current.filter((p) => p.id !== policyOrId)
      : [...current, policyOrId];

  return {
    ...prospect,
    policies: nextPolicies,
    policiesCount: nextPolicies.length,
  };
}

export async function importProductsSeedBatch(uid, catalog = []) {
  assertUid(uid);
  if (!Array.isArray(catalog) || catalog.length === 0) return 0;

  const batch = writeBatch(db);
  catalog.forEach((item, idx) => {
    const id = item.id || `pr-seed-${idx + 1}`;
    batch.set(
      doc(db, "users", uid, COLLECTIONS.products, id),
      stripUndefined({
        ...item,
        id,
        active: item.active !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
  });

  await batch.commit();
  return catalog.length;
}