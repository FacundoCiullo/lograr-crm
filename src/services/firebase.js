// Reemplazá estos valores por las variables de entorno de tu proyecto (.env.local)
// Si es solo demo local, podés exportar null y usar localStorage en el hook.
export const isFirebaseConfigured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY);
