export const SLOT_MINUTES = 30;
export const ROW_HEIGHT = 48;
export const GRID_START_HOUR = 8;
export const GRID_END_HOUR = 20;
export const GRID_START_MINUTES = GRID_START_HOUR * 60;
export const GRID_END_MINUTES = GRID_END_HOUR * 60;

export const DAY_CARD_HEIGHT = 558;
export const AGENDA_HEIGHT = 968;

export const HOURS = Array.from(
  { length: GRID_END_HOUR - GRID_START_HOUR + 1 },
  (_, i) => GRID_START_HOUR + i
);

export const ALL_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const total = GRID_START_MINUTES + i * SLOT_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`;
});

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

export const MEETING_TYPES = [
  { label: "1ª Reunión", caseClass: "case-normal" },
  { label: "2ª Reunión", caseClass: "case-followup" },
  { label: "Revisión de Plan", caseClass: "case-success" },
  { label: "Firma de alta", caseClass: "case-high" },
  { label: "Renovación de póliza", caseClass: "case-urgent" },
];

export const WEEKDAYS_ES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm || "08:00").split(":").map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

export function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso) {
  const [y, m, d] = String(iso || "2027-01-01").split("-").map(Number);
  return new Date(y || 2027, (m || 1) - 1, d || 1);
}

export function getMondayOfWeek(iso) {
  const base = parseIsoDate(iso);
  const day = base.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return base;
}

export function getWeekNumber(iso) {
  const date = parseIsoDate(iso);
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
}

export function parseTopic(topic = "") {
  const raw = String(topic || "");
  const match = MEETING_TYPES.find((t) =>
    raw.toLowerCase().startsWith(t.label.toLowerCase())
  );
  if (!match) {
    return {
      meta: MEETING_TYPES[0],
      typeLabel: MEETING_TYPES[0].label,
      note: raw,
    };
  }
  const rest = raw.slice(match.label.length).replace(/^\s*[—-]\s*/, "");
  return { meta: match, typeLabel: match.label, note: rest };
}

export function resolveCaseClass(appt, prospectMetaMap) {
  if (appt?.muted) return "case-muted";
  const priority = prospectMetaMap.get(appt?.clientName)?.priority;
  if (priority === "Urgente") return "case-urgent";
  if (priority === "Alta") return "case-high";
  return parseTopic(appt?.topic).meta.caseClass;
}

export function getDayItemState(appt, now, todayIso) {
  if (appt?.muted) return "muted";
  if (appt.date < todayIso) return "done";
  if (appt.date > todayIso) return "upcoming";

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = timeToMinutes(appt.time);
  const endMin = startMin + Number(appt.durationMin || SLOT_MINUTES);

  if (nowMin >= endMin) return "done";
  if (nowMin >= startMin && nowMin < endMin) return "live";
  return "upcoming";
}
