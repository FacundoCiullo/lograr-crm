import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCKl3HhamqhP-dAekahik8LvzGzatfzPho",
  authDomain: "lograr-crm.firebaseapp.com",
  databaseURL: "https://lograr-crm-default-rtdb.firebaseio.com",
  projectId: "lograr-crm",
  storageBucket: "lograr-crm.firebasestorage.app",
  messagingSenderId: "521850219651",
  appId: "1:521850219651:web:574da3a890acea89d23fb6",
  measurementId: "G-YHE7KWP9HF",
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analyticsPromise = Promise.resolve(null);
