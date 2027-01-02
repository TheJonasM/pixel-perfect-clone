/** Acciones de la consola. Cada una valida el rol, persiste y deja rastro en el Audit Log. */
import { OPERATORS, SEED_MODERATION, SEED_SANCTIONS, SEED_TICKETS } from "@/data/adminSeed";
import {
  activeOperator, appendAudit, assertCan, commit, getAdminSession, newId, readState, stamp, writeState,
  type AdminState, type CaseOverlay,
} from "@/services/adminCore";
import { buildCases, buildModeration, operatorName, type LoadedCases } from "@/services/adminSources";
import {
  getAlerts, listSuspiciousAlertReports, setAlertFoundByOps, setAlertReviewStatus,
} from "@/services/alertsService";
import {
  dismissReports, setAuthorSuspension, setModerationHidden, setReportThreshold,
} from "@/services/communityService";
import { ORGANIZATIONS } from "@/services/organizationsService";
import { listPets, resolveRescue, updatePet } from "@/services/petsService";
import type {
  AutoApprovalRules, Availability, CaseOutcome, ModerationRule, OpsCase, Sanction, SanctionAction,
  SanctionReason, TerritoryScope,
} from "@/types/admin";

export const OUTCOME_LABELS: Record<CaseOutcome, string> = {
  reunited: "Reencuentro",
  false_report: "Reporte falso / rechazado",
  duplicate: "Duplicado",
  no_contact: "Sin respuesta del tutor",
  withdrawn: "Retirado por el tutor",
  unresolved: "Sin resolver",
};

export const SANCTION_ACTION_LABELS: Record<SanctionAction, string> = {
  dismiss: "Descartar",
  hide: "Ocultar contenido",
  warn: "Advertencia",
  suspend_7d: "Suspender 7 días",
  suspend_permanent: "Suspensión permanente",
};

export const SANCTION_REASON_LABELS: Record<SanctionReason, string> = {
  spam: "Spam o publicidad",
  scam: "Estafa o fraude",
  abuse: "Acoso o lenguaje ofensivo",
  animal_cruelty: "Maltrato o amenaza animal",
  false_info: "Información falsa",
  privacy: "Expone datos personales",
  no_violation: "No incumple las normas",
};

const required = (value: string, message: string) => {
  const text = value.trim();
  if (!text) throw new Error(message);
  return text;
};

type Context = LoadedCases & { state: AdminState; effects: (() => Promise<unknown> | void)[] };

/** Lee las fuentes, aplica el cambio, guarda y solo entonces escribe en los servicios públicos. */
async function withCases(change: (context: Context) => void) {
  const [alerts, pets] = await Promise.all([getAlerts(), listPets()]);
  const state = readState();
  const context: Context = { ...buildCases(state, { alerts, pets, sightings: [], reports: listSuspiciousAlertReports() }), state, effects: [] };
  change(context);
  writeState(state);
  for (const effect of context.effects) await effect();
}

function editCase(context: Context, caseId: string, change: Partial<CaseOverlay>, action: string, detail: string) {
  const item = context.cases.find((candidate) => candidate.caseId === caseId);
  const key = context.keys.get(caseId);
  if (!item || !key) throw new Error(`No encontramos ${caseId}.`);
  const now = new Date().toISOString();
  const overlay = context.state.cases[key] ?? {};
  context.state.cases[key] = {
    ...overlay,
    ...change,
    updatedAt: now,
    events: [...(overlay.events ?? []), { id: newId("event"), at: now, label: `${action}: ${detail}`, actor: activeOperator().name }],
  };
  appendAudit(context.state, { action, target: caseId, detail, caseId, territoryId: item.territoryId });
  return item;
}

export async function approveCases(caseIds: string[]) {
  assertCan("cases");
  await withCases((context) => {
    const pending = context.cases.filter((item) => caseIds.includes(item.caseId) && item.approval === "pending" && item.status === "open");
    if (!pending.length) throw new Error("Ninguno de los casos seleccionados está pendiente de aprobación.");
    pending.forEach((item) => {
      editCase(context, item.caseId, { approval: "approved", approvalMode: "manual" }, "Aprobó", "Publicación aprobada");
      if (item.source === "alert") context.effects.push(() => setAlertReviewStatus(item.sourceId, "approved"));
    });
  });
}

export async function rejectCases(caseIds: string[], reason: string) {
  assertCan("cases");
  const note = required(reason, "Escribe el motivo del rechazo.");
  await withCases((context) => {
    const targets = context.cases.filter((item) => caseIds.includes(item.caseId) && item.status === "open");
    if (!targets.length) throw new Error("No hay casos abiertos en la selección.");
    targets.forEach((item) => {
      const closure = { at: new Date().toISOString(), outcome: "false_report" as const, note };
      editCase(context, item.caseId, { approval: "rejected", approvalMode: "manual", closure }, "Rechazó", note);
      if (item.source === "alert") context.effects.push(() => setAlertReviewStatus(item.sourceId, "rejected"));
    });
  });
}

export async function assignCase(caseId: string, operatorId: string | null) {
  assertCan("cases");
  await withCases((context) => {
    editCase(context, caseId, { assigneeId: operatorId }, "Reasignó", operatorName(operatorId));
  });
}

export async function setCasePartner(caseId: string, partnerId: string | null) {
  assertCan("cases");
  await withCases((context) => {
    const name = ORGANIZATIONS.find((item) => item.id === partnerId)?.name ?? "Sin aliado";
    editCase(context, caseId, { partnerId }, "Cambió aliado", name);
  });
}

export async function closeCase(caseId: string, outcome: CaseOutcome, note: string) {
  assertCan("cases");
  const text = required(note, "Escribe una nota de cierre.");
  await withCases((context) => {
    const item = editCase(context, caseId, { closure: { at: new Date().toISOString(), outcome, note: text } }, "Cerró", `${OUTCOME_LABELS[outcome]}. ${text}`);
    if (item.source === "alert" && outcome === "reunited") context.effects.push(() => setAlertFoundByOps(item.sourceId, true));
    if (item.source === "alert" && outcome === "false_report") context.effects.push(() => setAlertReviewStatus(item.sourceId, "rejected"));
    if (item.source === "live_rescue" && outcome === "reunited") context.effects.push(() => resolveRescue(item.sourceId));
  });
}

export async function reopenCase(caseId: string, reason: string) {
  assertCan("cases");
  const text = required(reason, "Escribe por qué se reabre el caso.");
  await withCases((context) => {
    const previous = context.cases.find((item) => item.caseId === caseId);
    if (previous?.status !== "closed") throw new Error("Solo se puede reabrir un caso cerrado.");
    const item = editCase(context, caseId, { closure: null, reopenedCount: previous.reopenedCount + 1 }, "Reabrió", text);
    if (item.source === "alert") {
      context.effects.push(() => setAlertFoundByOps(item.sourceId, false));
      if (item.approval === "rejected") {
        delete context.state.cases[context.keys.get(caseId)!]!.approval;
        context.effects.push(() => setAlertReviewStatus(item.sourceId, "pending"));
      }
    }
    if (item.source === "live_rescue") context.effects.push(() => reactivateRescue(item.sourceId));
  });
}

/** Reabre el mismo rescate sin crear uno nuevo, para conservar su número de caso. */
async function reactivateRescue(petId: string) {
  const pet = (await listPets()).find((item) => item.id === petId);
  if (!pet?.activeRescue) return;
  await updatePet(petId, { status: "lost", qrEmergencyMode: true, activeRescue: { ...pet.activeRescue, stage: "active_search" } });
}

export type PiiSubject = { type: "case" | "ticket"; id: string };

export async function revealContact(subject: PiiSubject, reason: string) {
  const why = required(reason, "Indica el motivo de la consulta.");
  let contact: { email: string; phone: string } | undefined;
  if (subject.type === "case") {
    assertCan("cases");
    await withCases((context) => {
      contact = context.contacts.get(subject.id);
      appendAudit(context.state, { action: "Consultó datos personales", target: subject.id, detail: why, caseId: subject.id });
    });
  } else {
    assertCan("support");
    contact = SEED_TICKETS.find((item) => item.code === subject.id)?.contact;
    commit(() => ({ action: "Consultó datos personales", target: subject.id, detail: why }));
  }
  if (!contact) throw new Error("No hay datos de contacto para este registro.");
  return contact;
}

export async function sendBroadcast(scope: TerritoryScope, message: string) {
  assertCan("cases");
  const text = required(message, "Escribe el mensaje de la alerta.");
  commit((state) => {
    state.broadcasts = [{ ...stamp("broadcast", scope), scope, message: text, authorName: activeOperator().name }, ...state.broadcasts];
    return { action: "Emitió broadcast", target: scope, detail: text, territoryId: scope };
  });
}

export async function setApprovalRules(rules: AutoApprovalRules) {
  assertCan("cases");
  commit((state) => {
    state.approvalRules = { ...rules, maxRiskScore: Math.min(100, Math.max(0, Math.round(rules.maxRiskScore))) };
    return {
      action: "Cambió reglas Zero-Touch",
      target: "Motor de Confianza",
      detail: `Nivel 3 ${rules.autoApproveVerifiedLevel3 ? "sí" : "no"} · riesgo ≤ ${rules.maxRiskScore} · teléfono ${rules.requireVerifiedPhoneForUrgent ? "sí" : "no"} · SLA ${rules.autoReassignOnSlaBreach ? "sí" : "no"}`,
    };
  });
}

export async function setAvailability(operatorId: string, availability: Availability) {
  assertCan("mywork");
  const session = getAdminSession();
  if (session.operatorId !== operatorId && session.activeRole !== "SUPER_ADMIN") throw new Error("Solo puedes cambiar tu disponibilidad.");
  commit((state) => {
    state.availability[operatorId] = availability;
    const label = { available: "Disponible", in_rescue: "En rescate", paused: "En pausa" }[availability];
    return { action: "Cambió disponibilidad", target: operatorName(operatorId), detail: label };
  });
}

export async function addHandover(toId: string, note: string) {
  assertCan("mywork");
  const text = required(note, "Escribe la nota de relevo.");
  if (!OPERATORS.some((item) => item.id === toId)) throw new Error("Elige quién recibe el turno.");
  commit((state) => {
    state.handovers = [{ ...stamp("handover"), fromId: activeOperator().id, toId, note: text }, ...state.handovers];
    return { action: "Dejó entrega de turno", target: operatorName(toId), detail: text };
  });
}

export async function acknowledgeHandover(id: string) {
  assertCan("mywork");
  commit((state) => {
    const now = new Date().toISOString();
    state.handovers = state.handovers.map((item) => (item.id === id ? { ...item, acknowledgedAt: now, updatedAt: now } : item));
    return { action: "Recibió entrega de turno", target: id, detail: "Confirmada" };
  });
}

/* ---------- Mesa de apoyo ---------- */

const findTicket = (code: string) => {
  const ticket = SEED_TICKETS.find((item) => item.code === code);
  if (!ticket) throw new Error(`No encontramos ${code}.`);
  return ticket;
};

export async function replyTicket(code: string, text: string, internal: boolean) {
  assertCan("support");
  const body = required(text, "Escribe el mensaje.");
  const ticket = findTicket(code);
  commit((state) => {
    const overlay = state.tickets[code] ?? {};
    const message = { id: newId("msg"), author: "operator" as const, authorName: activeOperator().name, text: body, at: new Date().toISOString(), internal };
    state.tickets[code] = { ...overlay, messages: [...(overlay.messages ?? []), message] };
    return { action: internal ? "Agregó nota interna" : "Respondió al usuario", target: code, detail: body.slice(0, 80), territoryId: ticket.territoryId };
  });
}

export async function resolveTicket(code: string) {
  assertCan("support");
  const ticket = findTicket(code);
  commit((state) => {
    state.tickets[code] = { ...state.tickets[code], status: "resolved", resolvedAt: new Date().toISOString() };
    return { action: "Resolvió ticket", target: code, detail: ticket.subject, territoryId: ticket.territoryId };
  });
}

export async function teachRastro(code: string, title: string, answer: string) {
  assertCan("support");
  const heading = required(title, "Ponle un título a la propuesta.");
  const body = required(answer, "Escribe la respuesta que Rastro debe aprender.");
  const ticket = findTicket(code);
  commit((state) => {
    state.proposals = [
      { ...stamp("kb", ticket.territoryId), ticketId: code, title: heading, answer: body, status: "pending_review", authorName: activeOperator().name },
      ...state.proposals,
    ];
    return { action: "Propuso conocimiento para Rastro", target: code, detail: heading, territoryId: ticket.territoryId };
  });
}

/* ---------- Trust & Safety ---------- */

export async function applySanction(itemId: string, action: SanctionAction, reason: SanctionReason, note: string) {
  assertCan("moderation");
  if ((action === "dismiss") !== (reason === "no_violation")) {
    throw new Error(action === "dismiss" ? "Para descartar, el motivo es «No incumple las normas»." : "Elige qué norma se incumple.");
  }
  const alerts = await getAlerts();
  const state = readState();
  const item = buildModeration(state, { alerts, reports: listSuspiciousAlertReports() }).find((candidate) => candidate.id === itemId);
  if (!item) throw new Error("Este reporte ya no está disponible.");

  const suspend = action === "suspend_7d" || action === "suspend_permanent";
  const expiresAt = action === "suspend_7d" ? new Date(Date.now() + 7 * 86_400_000).toISOString() : undefined;
  const hidden = action === "dismiss" ? false : action === "warn" ? item.hidden : true;
  const sanction: Sanction = {
    ...stamp("sanction", item.territoryId), itemId, authorId: item.authorId, authorName: item.authorName,
    action, reason, note: note.trim(), actorName: activeOperator().name, ...(expiresAt ? { expiresAt } : {}),
  };
  state.sanctions = [sanction, ...state.sanctions];
  state.decisions[itemId] = { hidden, reportCount: item.reportCount, at: sanction.createdAt };
  appendAudit(state, { action: SANCTION_ACTION_LABELS[action], target: `${item.authorName} (${item.kind})`, detail: SANCTION_REASON_LABELS[reason], territoryId: item.territoryId });
  writeState(state);

  if (SEED_MODERATION.some((seed) => seed.id === itemId)) return;
  if (item.kind === "post" || item.kind === "short") {
    if (action === "dismiss") dismissReports(item.kind, item.targetId);
    else setModerationHidden(item.kind, item.targetId, hidden);
  }
  if (item.kind === "alert") {
    if (hidden) await setAlertReviewStatus(item.targetId, "rejected");
    else if (action === "dismiss" && item.hidden) await setAlertReviewStatus(item.targetId, "approved");
  }
  if (suspend) setAuthorSuspension(item.authorId, expiresAt ?? "permanent");
  else if (action === "dismiss" && item.kind === "profile") setAuthorSuspension(item.authorId, null);
}

export const sanctionHistory = (sanctions: Sanction[], authorId: string) =>
  [...sanctions, ...SEED_SANCTIONS.filter((seed) => !sanctions.some((item) => item.id === seed.id))].filter((item) => item.authorId === authorId);

export async function setModerationRule(rule: ModerationRule) {
  assertCan("moderation");
  const threshold = Math.min(20, Math.max(1, Math.round(rule.threshold)));
  commit(() => ({
    action: "Cambió regla preventiva",
    target: "Trust & Safety",
    detail: rule.autoHideEnabled ? `Ocultar desde ${threshold} reportes` : "Desactivada",
  }));
  setReportThreshold(rule.autoHideEnabled ? threshold : 0);
}
