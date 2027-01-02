export const ALL_STAGES = [
  "Contactar prospecto",
  "Primera reunión agendada",
  "Primera reunión realizada",
  "Segunda reunión agendada",
  "Segunda reunión realizada",
  "Propuesta presentada",
  "Propuesta aceptada y en trámite de alta",
  "Cliente activo",
  "No interesado",
  "Reagendar",
];

export const PRIORITIES = ["Urgente", "Alta", "Media", "Baja"];

export const PRIORITY_BADGE = {
  Urgente: "crm-case-pill case-urgent",
  Alta: "bg-white/15 text-white ring-1 ring-white/25",
  Media: "crm-case-card case-normal",
  Baja: "crm-case-card case-muted",
};

export const FOLDER_TABS = [
  { id: "client", label: "Cliente", short: "CLI", icon: "user", dot: "crm-case-dot case-normal" },
  { id: "personal", label: "Personales", short: "PER", icon: "clock", dot: "crm-case-dot case-high" },
  { id: "plan", label: "Plan", short: "PLN", icon: "layers", dot: "crm-case-dot case-followup" },
  { id: "documentation", label: "Documentación", short: "DOC", icon: "file", dot: "crm-case-dot case-success" },
  { id: "history", label: "Historial", short: "HIS", icon: "archive", dot: "crm-case-dot case-muted" },
];

export function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CL";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function formatArs(value) {
  return `$${(Number(value) || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

export function getPolicyAmountArs(pol) {
  return Number(pol?.premiumArs ?? 0) || 0;
}

export function getPolicyExpiryBadge(expiresAt) {
  if (!expiresAt) {
    return { label: "Sin vencimiento", caseClass: "case-muted" };
  }
  const iso = String(expiresAt).slice(0, 10);
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { label: iso, caseClass: "case-muted" };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed - today) / 86400000);

  if (diffDays < 0) {
    return { label: `Vencida (${Math.abs(diffDays)}d)`, caseClass: "case-urgent" };
  }
  if (diffDays <= 30) {
    return { label: `Vence en ${diffDays}d`, caseClass: "case-high" };
  }
  return { label: `Vigente (${diffDays}d)`, caseClass: "case-success" };
}

export function addOneMonthIso(isoDate) {
  const raw = isoDate ? String(isoDate).slice(0, 10) : "";
  const [y, m, d] = raw.split("-").map(Number);
  const base = y && m && d ? new Date(y, m - 1, d) : new Date();
  if (Number.isNaN(base.getTime())) return "";

  const targetMonth = base.getMonth() + 1;
  const targetYear = base.getFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(base.getDate(), lastDayOfTargetMonth);

  const renewed = new Date(targetYear, normalizedMonth, clampedDay);
  const ry = renewed.getFullYear();
  const rm = String(renewed.getMonth() + 1).padStart(2, "0");
  const rd = String(renewed.getDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}
