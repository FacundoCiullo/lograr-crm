// ============================================================================
// 1. VALIDACIÓN Y NORMALIZACIÓN DE ENLACES (SOLO HTTPS / GOOGLE DRIVE)
// ============================================================================
const ALLOWED_DRIVE_HOSTS = new Set([
  "drive.google.com",
  "docs.google.com",
  "lh3.googleusercontent.com",
]);

function parseSafeUrl(rawUrl = "") {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (parsed.protocol !== "https:") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isDriveUrl(rawUrl = "") {
  const parsed = parseSafeUrl(rawUrl);
  if (!parsed) return false;
  return ALLOWED_DRIVE_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidHttpsUrl(rawUrl = "") {
  return Boolean(parseSafeUrl(rawUrl));
}

// Mantiene compatibilidad si algún otro archivo todavía importa este nombre
export function isValidHttpUrl(rawUrl = "") {
  return isValidHttpsUrl(rawUrl);
}

export function normalizeDocumentUrl(rawUrl = "") {
  const parsed = parseSafeUrl(rawUrl);
  if (!parsed) return "";

  const host = parsed.hostname.toLowerCase();

  // Formato: https://drive.google.com/file/d/<ID>/view...
  if (host === "drive.google.com") {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) {
      return `https://drive.google.com/uc?export=view&id=${fileMatch[1]}`;
    }

    // Formato: https://drive.google.com/open?id=<ID> o uc?id=<ID>
    const idParam = parsed.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
      return `https://drive.google.com/uc?export=view&id=${idParam}`;
    }
  }

  return parsed.toString();
}

// ============================================================================
// 2. CONSTRUCTOR DE REGISTRO EN FIRESTORE (SIN FIREBASE STORAGE)
// ============================================================================
export function buildClientDocumentRecord({
  prospectId,
  orderNumber = 1,
  title,
  description,
  url,
  fileName,
}) {
  if (!prospectId) {
    throw new Error("Falta prospectId para adjuntar el documento.");
  }

  const cleanUrl = normalizeDocumentUrl(url);
  if (!isValidHttpsUrl(cleanUrl)) {
    throw new Error(
      "Ingresá un enlace seguro que empiece con https:// (imagen o Google Drive)."
    );
  }

  const defaultTitle = `Imagen ${orderNumber}`;
  const cleanTitle = String(title || "").trim().slice(0, 120) || defaultTitle;
  const cleanDescription = String(description || "").trim().slice(0, 500);
  const label = cleanDescription
    ? `${cleanTitle} — ${cleanDescription}`
    : cleanTitle;

  const docId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id: docId,
    order: Number(orderNumber) || 1,
    title: cleanTitle,
    description: cleanDescription,
    name: String(fileName || cleanTitle).trim().slice(0, 120),
    label,
    type: "image/url",
    source: isDriveUrl(cleanUrl) ? "drive" : "url",
    url: cleanUrl,
    originalUrl: String(url || "").trim(),
    uploadedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 3. ELIMINACIÓN (NO-OP: NO HAY ARCHIVO BINARIO EN STORAGE)
// ============================================================================
export async function deleteClientDocument() {
  return Promise.resolve();
}
