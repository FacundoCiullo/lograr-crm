import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// ============================================================================
// 1. CONFIGURACIÓN DE FIREBASE (ENV CON RESPALDO DE PROYECTO)
// ============================================================================
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyCKl3HhamqhP-dAekahik8LvzGzatfzPho",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "lograr-crm.firebaseapp.com",
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    "https://lograr-crm-default-rtdb.firebaseio.com",
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || "lograr-crm",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "521850219651",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:521850219651:web:574da3a890acea89d23fb6",
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-YHE7KWP9HF",
};

// ============================================================================
// 2. INICIALIZACIÓN DE SERVICIOS (AUTH Y FIRESTORE)
// ============================================================================
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
