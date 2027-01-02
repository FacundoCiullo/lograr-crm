import { collection, getDocs, getFirestore } from "firebase/firestore";
import { app } from "../database/firebase";

export async function testFirestoreDirect() {
  const db = getFirestore(app);
  const snap = await getDocs(collection(db, "items"));
  console.log("[firestorePing] docs:", snap.size);
  return snap.size;
}
