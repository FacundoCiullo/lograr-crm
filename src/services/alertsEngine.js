import { serverTimestamp } from "firebase/firestore";
import { COLLECTIONS, upsertItem } from "./dataSource";

// ============================================================================
// 1. CONSTANTES Y UMBRALES
// ============================================================================
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const POLICY_DUE_WINDOW_DAYS = 7;
const FOLLOW_UP_STALE_DAYS = 7;
const PROPOSAL_STALE_DAYS = 5;

const CLOSED_STAGES = new Set(["Cliente activo", "No interesado"]);
const PROPOSAL_STAGES = new Set([
  "Propuesta presentada",
  "Propuesta aceptada y en trámite de alta",
]);

// ============================================================================
// 2. HELPERS DE FECHA Y NORMALIZACIÓN
// ============================================================================
function toDateSafe(value) {
  if (!value) return null;
  if (typeof value?.toDate === "function") {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) {
      const [, y, m, day] = isoMatch.map(Number);
      const d = new Date(y, m - 1, day, 12, 0, 0, 0);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function toIsoDay(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function extractPolicyDueDate(policy) {
  if (!policy || typeof policy !== "object") return null;
  const raw =
    policy.expiresAt ??
    policy.dueDate ??
    policy.expirationDate ??
    policy.renewalDate ??
    policy.validUntil ??
    policy.endDate ??
    null;
  return toDateSafe(raw);
}

function extractProductName(policy) {
  if (!policy || typeof policy !== "object") return "Producto sin nombre";
  return (
    policy.productName ||
    policy.name ||
    policy.title ||
    policy.branch ||
    policy.type ||
    "Producto sin nombre"
  );
}

function buildExistingAlertKeys(alerts = []) {
  const keys = new Set();
  for (const alert of alerts) {
    if (!alert) continue;
    if (alert.id) keys.add(String(alert.id));
    if (alert.alertKey) keys.add(String(alert.alertKey));
  }
  return keys;
}

// ============================================================================
// 3. VENCIMIENTOS DE PRODUCTOS / PÓLIZAS (policy_due)
// ============================================================================
function buildPolicyDueAlerts({ prospects = [], now }) {
  const candidates = [];
  const nowDayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  for (const prospect of prospects) {
    if (!prospect?.id || prospect.archived) continue;
    const policies = Array.isArray(prospect.policies) ? prospect.policies : [];

    for (let idx = 0; idx < policies.length; idx += 1) {
      const policy = policies[idx];
      const dueDate = extractPolicyDueDate(policy);
      if (!dueDate) continue;

      const dueDayStart = new Date(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate()
      ).getTime();
      const daysLeft = Math.round((dueDayStart - nowDayStart) / MS_PER_DAY);

      if (daysLeft > POLICY_DUE_WINDOW_DAYS) continue;

      const policyId = policy?.id || policy?.number || `idx-${idx}`;
      const productName = extractProductName(policy);
      const policyNumber = policy?.number || policy?.policyNumber || null;
      const expiresAtIso = toIsoDay(dueDate);
      const alertKey = `alert-policy-due-${prospect.id}-${policyId}`;

      const isExpired = daysLeft < 0;
      const statusText = isExpired
        ? `venció hace ${Math.abs(daysLeft)} día(s)`
        : daysLeft === 0
          ? "vence hoy"
          : `vence en ${daysLeft} día(s)`;

      candidates.push({
        id: alertKey,
        alertKey,
        type: "policy_due",
        severity: isExpired || daysLeft <= 2 ? "urgent" : "high",
        title: `Vencimiento: ${productName} — ${prospect.name || "Cliente"}`,
        message: `${productName}${policyNumber ? ` #${policyNumber}` : ""} ${statusText} (${expiresAtIso}).`,
        details: {
          productName,
          policyNumber,
          expiresAt: expiresAtIso,
          daysLeft,
          expired: isExpired,
        },
        read: false,
        archived: false,
        targetView: "prospects",
        prospectId: prospect.id,
        policyId,
        clientName: prospect.name || "Cliente",
      });
    }
  }

  return candidates;
}

// ============================================================================
// 4. ALERTAS IMPORTANTES DE CARTERA (4 REGLAS)
// ============================================================================
function buildImportantPortfolioAlerts({ prospects = [], appointments = [], now }) {
  const candidates = [];
  const todayIso = toIsoDay(now);

  const activeApptProspectIds = new Set(
    appointments
      .filter((a) => a && !a.muted && a.date && String(a.date) >= todayIso)
      .map((a) => a.prospectId)
      .filter(Boolean)
  );
  const activeApptClientNames = new Set(
    appointments
      .filter((a) => a && !a.muted && a.date && String(a.date) >= todayIso)
      .map((a) => String(a.clientName || "").trim().toLowerCase())
      .filter(Boolean)
  );

  for (const prospect of prospects) {
    if (!prospect?.id || prospect.archived) continue;
    const clientName = prospect.name || "Cliente";
    const policies = Array.isArray(prospect.policies) ? prospect.policies : [];
    const docs = Array.isArray(prospect.documents) ? prospect.documents : [];
    const lastTouch =
      toDateSafe(prospect.lastContactAt) ||
      toDateSafe(prospect.updatedAt) ||
      toDateSafe(prospect.createdAt);
    const daysAgo = lastTouch
      ? Math.floor((now.getTime() - lastTouch.getTime()) / MS_PER_DAY)
      : null;

    // 1) Cliente activo sin póliza o sin prima cargada
    const amountArs = Number(prospect.amountArs ?? 0) || 0;
    if (
      prospect.stage === "Cliente activo" &&
      (policies.length === 0 || amountArs <= 0)
    ) {
      const alertKey = `alert-missing-policy-${prospect.id}`;
      candidates.push({
        id: alertKey,
        alertKey,
        type: "missing_policy",
        severity: "high",
        title: `Cliente activo sin póliza/prima — ${clientName}`,
        message:
          "Revisá la ficha del cliente para asociar póliza activa y prima en ARS.",
        details: {
          stage: prospect.stage,
          policiesCount: policies.length,
          amountArs,
        },
        read: false,
        archived: false,
        targetView: "prospects",
        prospectId: prospect.id,
        clientName,
      });
    }

    // 2) Propuesta trabada sin movimiento
    if (
      PROPOSAL_STAGES.has(prospect.stage) &&
      (daysAgo === null || daysAgo >= PROPOSAL_STALE_DAYS)
    ) {
      const alertKey = `alert-proposal-stale-${prospect.id}`;
      candidates.push({
        id: alertKey,
        alertKey,
        type: "proposal_stale",
        severity: "high",
        title: `Propuesta sin respuesta — ${clientName}`,
        message:
          daysAgo !== null
            ? `En "${prospect.stage}" hace ${daysAgo} día(s). Conviene hacer seguimiento.`
            : `En "${prospect.stage}" sin fecha de último contacto.`,
        details: { stage: prospect.stage, daysAgo },
        read: false,
        archived: false,
        targetView: "prospects",
        prospectId: prospect.id,
        clientName,
      });
    }

    // 3) Documentación faltante en trámite de alta
    if (
      prospect.stage === "Propuesta aceptada y en trámite de alta" &&
      docs.length === 0
    ) {
      const alertKey = `alert-docs-missing-${prospect.id}`;
      candidates.push({
        id: alertKey,
        alertKey,
        type: "docs_missing",
        severity: "urgent",
        title: `Falta documentación para alta — ${clientName}`,
        message:
          "El cliente aceptó la propuesta pero no tiene documentos cargados en su ficha.",
        details: { stage: prospect.stage, documentsCount: 0 },
        read: false,
        archived: false,
        targetView: "prospects",
        prospectId: prospect.id,
        clientName,
      });
    }

    // 4) Reagendar sin turno futuro asignado
    const hasFutureAppt =
      activeApptProspectIds.has(prospect.id) ||
      activeApptClientNames.has(clientName.trim().toLowerCase());
    if (prospect.stage === "Reagendar" && !hasFutureAppt) {
      const alertKey = `alert-reschedule-no-appt-${prospect.id}`;
      candidates.push({
        id: alertKey,
        alertKey,
        type: "reschedule_no_appt",
        severity: "followup",
        title: `Reagendar sin turno futuro — ${clientName}`,
        message:
          "El prospecto figura en Reagendar pero no tiene reuniones próximas en la agenda.",
        details: { stage: prospect.stage },
        read: false,
        archived: false,
        targetView: "agenda",
        prospectId: prospect.id,
        clientName,
      });
    }

    // Seguimiento general estancado
    if (
      !CLOSED_STAGES.has(prospect.stage) &&
      !PROPOSAL_STAGES.has(prospect.stage) &&
      prospect.stage !== "Reagendar" &&
      (daysAgo === null || daysAgo >= FOLLOW_UP_STALE_DAYS)
    ) {
      const alertKey = `alert-followup-${prospect.id}`;
      candidates.push({
        id: alertKey,
        alertKey,
        type: "follow_up",
        severity: "followup",
        title: `Seguimiento pendiente — ${clientName}`,
        message:
          daysAgo !== null
            ? `Etapa "${prospect.stage || "Sin etapa"}" sin actividad hace ${daysAgo} día(s).`
            : `Etapa "${prospect.stage || "Sin etapa"}" sin fecha de último contacto.`,
        details: { stage: prospect.stage || "Sin etapa", daysAgo },
        read: false,
        archived: false,
        targetView: "prospects",
        prospectId: prospect.id,
        clientName,
      });
    }
  }

  return candidates;
}

// ============================================================================
// 5. MOTOR PRINCIPAL (SINCRONIZACIÓN DEDUPLICADA A FIRESTORE)
// ============================================================================
export async function syncAutomatedAlerts({
  uid,
  prospects = [],
  appointments = [],
  existingAlerts = [],
  now = new Date(),
}) {
  if (!uid) return { created: 0, skipped: 0 };

  const existingKeys = buildExistingAlertKeys(existingAlerts);

  const allCandidates = [
    ...buildPolicyDueAlerts({ prospects, now }),
    ...buildImportantPortfolioAlerts({ prospects, appointments, now }),
  ];

  const uniqueByKey = new Map();
  for (const candidate of allCandidates) {
    if (!candidate.alertKey) continue;
    if (
      !existingKeys.has(candidate.alertKey) &&
      !uniqueByKey.has(candidate.alertKey)
    ) {
      uniqueByKey.set(candidate.alertKey, candidate);
    }
  }

  const toCreate = Array.from(uniqueByKey.values());
  for (const alert of toCreate) {
    await upsertItem(uid, COLLECTIONS.alerts, {
      ...alert,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return {
    created: toCreate.length,
    skipped: allCandidates.length - toCreate.length,
  };
}
