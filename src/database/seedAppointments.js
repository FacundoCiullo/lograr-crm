import {
  collection,
  doc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import seedAppointments from "../data/seedAppointments.json";
import { COLLECTIONS, stripUndefined } from "../services/dataSource";

const BATCH_LIMIT = 400;

export async function seedAppointmentsToFirebase(db, uid) {
  if (!uid) throw new Error("Falta uid para cargar los turnos.");

  // 1. Mapear nombres de prospectos ya cargados -> ID real en Firestore
  const prospectsSnap = await getDocs(
    collection(db, "users", uid, COLLECTIONS.prospects)
  );
  const prospectIdByName = new Map();
  for (const d of prospectsSnap.docs) {
    const name = String(d.data()?.name || "").trim().toLowerCase();
    if (name && !prospectIdByName.has(name)) {
      prospectIdByName.set(name, d.id);
    }
  }

  // 2. Filtrar solo turnos cuyo clientName exista en los prospectos del usuario
  const linked = seedAppointments.filter((item) =>
    prospectIdByName.has(String(item.clientName || "").trim().toLowerCase())
  );

  const colRef = collection(db, "users", uid, COLLECTIONS.appointments);
  let total = 0;

  for (let i = 0; i < linked.length; i += BATCH_LIMIT) {
    const chunk = linked.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);

    for (const item of chunk) {
      const ref = doc(colRef);
      const prospectId = prospectIdByName.get(
        String(item.clientName).trim().toLowerCase()
      );
      batch.set(
        ref,
        stripUndefined({
          ...item,
          id: ref.id,
          prospectId,
          isSeed: true,
          muted: Boolean(item.muted),
          durationMin: Number(item.durationMin || 30),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      total += 1;
    }

    await batch.commit();
  }

  return total;
}

export async function deleteUserAppointments(db, uid, { onlySeed = false } = {}) {
  if (!uid) throw new Error("Falta uid para borrar turnos.");

  const colRef = collection(db, "users", uid, COLLECTIONS.appointments);
  const snap = await getDocs(colRef);
  const targets = onlySeed
    ? snap.docs.filter((d) => d.data()?.isSeed === true)
    : snap.docs;

  if (!targets.length) return 0;

  let removed = 0;
  for (let i = 0; i < targets.length; i += BATCH_LIMIT) {
    const chunk = targets.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const d of chunk) {
      batch.delete(d.ref);
      removed += 1;
    }
    await batch.commit();
  }

  return removed;
}
