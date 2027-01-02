import {
  collection,
  doc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import seedProspects from "../data/seedProspects.json";
import { COLLECTIONS, stripUndefined } from "../services/dataSource";

const BATCH_LIMIT = 400;

export async function seedProspectsToFirebase(db, uid) {
  if (!uid) throw new Error("Falta uid para cargar los prospectos.");

  const colRef = collection(db, "users", uid, COLLECTIONS.prospects);
  let total = 0;

  for (let i = 0; i < seedProspects.length; i += BATCH_LIMIT) {
    const chunk = seedProspects.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);

    for (const item of chunk) {
      const ref = doc(colRef);
      batch.set(
        ref,
        stripUndefined({
          ...item,
          id: ref.id,
          isSeed: true,
          archived: Boolean(item.archived),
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

export async function deleteAllUserProspects(db, uid, { onlySeed = false } = {}) {
  if (!uid) throw new Error("Falta uid para borrar prospectos.");

  const colRef = collection(db, "users", uid, COLLECTIONS.prospects);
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
