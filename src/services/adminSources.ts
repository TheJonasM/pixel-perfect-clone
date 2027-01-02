/** Convierte las fuentes vivas de PawFinds en casos, tickets y reportes de la consola. */
import { DEMO_CONTACT, OPERATORS, SEED_CASES, SEED_MODERATION, SEED_TICKETS, type SeedCase } from "@/data/adminSeed";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import { readState, type AdminState, type CaseOverlay } from "@/services/adminCore";
import { markDuplicates } from "@/services/adminMetrics";
import { listResolvedAlerts, type CommunitySighting, type SuspiciousAlertReport } from "@/services/alertsService";
import {
  getReportThreshold, listMembers, listPosts, listProfileReports, listShorts, listSuspensions,
} from "@/services/communityService";
import type { ContactMask, ModerationItem, OpsCase, Severity, SupportTicket } from "@/types/admin";
import type { PetAlert } from "@/types/alerts";
import type { PetProfile } from "@/types/pets";

const HOUR = 3_600_000;
const SLA_HOURS: Record<OpsCase["urgency"], number> = { critical: 4, high: 12, medium: 48, low: 120 };
const SPECIES: Record<string, string> = { dog: "Perro", cat: "Gato", other: "Otro", perro: "Perro", gato: "Gato", otro: "Otro" };

export interface Contact {
  email: string;
  phone: string;
}

export const maskContact = ({ email, phone }: Contact): ContactMask => ({
  email: email.replace(/^(.).*(@.*)$/, "$1•••$2"),
  phone: `••• ••• ${phone.replace(/\D/g, "").slice(-4)}`,
});

const hash = (value: string) => [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

function nearestTerritory({ lat, lng }: { lat: number; lng: number }) {
  const distance = (center: { lat: number; lng: number }) => (center.lat - lat) ** 2 + (center.lng - lng) ** 2;
  return MOCK_TERRITORIES.filter((item) => item.id !== "world")
    .reduce((best, item) => (distance(item.center) < distance(best.center) ? item : best)).id;
}

interface CaseDraft {
  key: string;
  number?: number;
  contact: Contact;
  /** Cierre que ya trae la fuente (alerta resuelta, rescate terminado…). */
  closedAt?: string;
  outcome?: OpsCase["outcome"];
  assigneeId: string | null;
  reopenedCount?: number;
  data: Pick<OpsCase,
    "source" | "sourceId" | "petName" | "species" | "territoryId" | "zone" | "description" | "reporterName" |
    "phoneVerified" | "trustLevel" | "riskScore" | "urgency" | "approval" | "createdAt" | "device" | "sightings" | "isDemo"
  > & { photo?: string };
}

const seedDraft = (seed: SeedCase): CaseDraft => ({
  key: `demo:${seed.number}`,
  number: seed.number,
  contact: DEMO_CONTACT(seed.number),
  assigneeId: seed.assigneeId,
  ...(seed.closedAt ? { closedAt: seed.closedAt } : {}),
  ...(seed.outcome ? { outcome: seed.outcome } : {}),
  ...(seed.reopenedCount ? { reopenedCount: seed.reopenedCount } : {}),
  data: {
    source: "demo", sourceId: String(seed.number), petName: seed.petName, species: seed.species,
    territoryId: seed.territoryId, zone: seed.zone, description: seed.description, reporterName: seed.reporterName,
    phoneVerified: seed.phoneVerified, trustLevel: seed.trustLevel, riskScore: seed.riskScore, urgency: seed.urgency,
    approval: seed.approval, createdAt: seed.createdAt, device: null, sightings: [], isDemo: true,
  },
});

function alertDraft(alert: PetAlert, sightings: CommunitySighting[], reports: SuspiciousAlertReport[], resolvedAt?: string): CaseDraft {
  const trustLevel = alert.userId?.startsWith("ceja-org") ? 3 : alert.userId ? 2 : 1;
  const suspicious = reports.filter((report) => report.alertId === alert.id).length;
  const assignees = ["op-mariana", "op-santiago", "op-santiago", null];
  return {
    key: `alert:${alert.id}`,
    contact: DEMO_CONTACT(hash(alert.id)),
    assigneeId: alert.id.startsWith("ceja-") ? assignees[hash(alert.id) % assignees.length]! : null,
    ...(resolvedAt ? { closedAt: resolvedAt, outcome: "reunited" as const } : {}),
    data: {
      source: "alert", sourceId: alert.id, petName: alert.name, species: SPECIES[alert.species] ?? alert.species,
      territoryId: nearestTerritory(alert.coordinates), zone: alert.location, description: alert.description,
      reporterName: alert.authorName, photo: alert.photo, phoneVerified: trustLevel >= 2, trustLevel,
      riskScore: Math.min(100, [55, 22, 8][trustLevel - 1]! + suspicious * 20 + (alert.description.length < 40 ? 15 : 0)),
      urgency: alert.urgency, approval: alert.reviewStatus, createdAt: alert.createdAt, device: null, isDemo: false,
      sightings: sightings
        .filter((item) => item.alertId === alert.id)
        .map((item) => ({ id: item.id, at: item.createdAt, place: `${item.location} · ${item.approximateTime}`, note: item.description })),
    },
  };
}

function rescueDraft(pet: PetProfile): CaseDraft | null {
  const rescue = pet.activeRescue;
  if (!rescue) return null;
  const reunited = rescue.stage === "reunited";
  return {
    key: `rescue:${pet.id}:${rescue.startedAt}`,
    contact: { email: "tutor.demo@correo.co", phone: pet.emergency.emergencyContactPhone },
    assigneeId: "op-mariana",
    ...(reunited ? { closedAt: pet.updatedAt, outcome: "reunited" as const } : {}),
    data: {
      source: "live_rescue", sourceId: pet.id, petName: pet.name, species: SPECIES[pet.species] ?? pet.species,
      territoryId: pet.gpsDevice ? nearestTerritory({ lat: pet.gpsDevice.lastLat, lng: pet.gpsDevice.lastLng }) : "la-ceja",
      zone: pet.gpsDevice?.safeZone.name ?? "Zona registrada", description: pet.colorAndMarks,
      reporterName: pet.emergency.emergencyContactName || "Tutor", photo: pet.photoUrl, phoneVerified: true,
      trustLevel: 3, riskScore: 5, urgency: "critical", approval: "approved", createdAt: rescue.startedAt, isDemo: false,
      device: pet.gpsDevice ? `${pet.gpsDevice.model} · ${pet.gpsDevice.serialOrImei} · batería ${pet.gpsDevice.batteryPct} %` : `QR ${pet.pawfindsId}`,
      sightings: (pet.sightings ?? []).map((item) => ({ id: item.id, at: item.reportedAt, place: item.placeText || "Ubicación GPS", note: item.note })),
    },
  };
}

const severityFor = (urgency: OpsCase["urgency"]): Severity => (urgency === "critical" ? "P1" : urgency === "high" ? "P2" : "P3");

export interface CaseSources {
  alerts: PetAlert[];
  pets: PetProfile[];
  sightings: CommunitySighting[];
  reports: SuspiciousAlertReport[];
}

export interface LoadedCases {
  cases: OpsCase[];
  contacts: Map<string, Contact>;
  keys: Map<string, string>;
  /** Verdadero si se asignaron números nuevos y hay que guardar el estado. */
  numbered: boolean;
}

/** Numera los casos nuevos dentro de `state`; quien llama decide cuándo guardarlo. */
export function buildCases(state: AdminState, sources: CaseSources): LoadedCases {
  const resolved = new Map(listResolvedAlerts().map((item) => [item.alertId, item.updatedAt]));
  const drafts = [
    ...SEED_CASES.map(seedDraft),
    ...sources.alerts.map((alert) => alertDraft(alert, sources.sightings, sources.reports, resolved.get(alert.id))),
    ...sources.pets.flatMap((pet) => rescueDraft(pet) ?? []),
  ];

  let numbered = false;
  [...drafts]
    .filter((draft) => draft.number === undefined && !state.caseNumbers[draft.key])
    .sort((left, right) => left.data.createdAt.localeCompare(right.data.createdAt))
    .forEach((draft) => {
      state.caseNumbers[draft.key] = state.nextCase++;
      numbered = true;
    });

  const contacts = new Map<string, Contact>();
  const keys = new Map<string, string>();
  const cases = drafts.map((draft): OpsCase => {
    const caseId = `CASE-${String(draft.number ?? state.caseNumbers[draft.key]).padStart(4, "0")}`;
    const overlay: CaseOverlay = state.cases[draft.key] ?? {};
    const closure = overlay.closure === undefined
      ? draft.closedAt ? { at: draft.closedAt, ...(draft.outcome ? { outcome: draft.outcome } : {}) } : null
      : overlay.closure;
    const urgency = draft.data.urgency;
    const live = draft.data.source === "live_rescue";
    const approval = overlay.approval ?? draft.data.approval;
    const updatedAt = overlay.updatedAt ?? closure?.at ?? draft.data.createdAt;
    contacts.set(caseId, draft.contact);
    keys.set(caseId, draft.key);
    return {
      ...draft.data,
      id: draft.key,
      caseId,
      title: `${draft.data.petName} · ${draft.data.zone}`,
      approval,
      ...(overlay.approvalMode ? { approvalMode: overlay.approvalMode } : {}),
      contact: maskContact(draft.contact),
      severity: closure ? "OK" : severityFor(urgency),
      status: closure ? "closed" : "open",
      ...(closure ? { closedAt: closure.at, ...(closure.outcome ? { outcome: closure.outcome } : {}) } : {}),
      reopenedCount: overlay.reopenedCount ?? draft.reopenedCount ?? 0,
      assigneeId: overlay.assigneeId === undefined ? draft.assigneeId : overlay.assigneeId,
      partnerId: overlay.partnerId ?? null,
      estimatedCost: { amount: 12_000 + ({ low: 0, medium: 9_000, high: 18_000, critical: 30_000 })[urgency] + (live ? 45_000 : 0) + (hash(draft.key) % 9) * 1_000, currency: "COP" },
      slaDueAt: new Date(new Date(draft.data.createdAt).getTime() + SLA_HOURS[urgency] * HOUR).toISOString(),
      events: [
        { id: `${draft.key}-open`, at: draft.data.createdAt, label: live ? "Modo Rescate activado" : "Reporte recibido", actor: draft.data.reporterName },
        ...draft.data.sightings.map((item) => ({ id: item.id, at: item.at, label: `Avistamiento: ${item.place}`, actor: "Comunidad" })),
        ...(overlay.events ?? []),
      ].sort((left, right) => left.at.localeCompare(right.at)),
      updatedAt,
    };
  });

  markDuplicates(cases);
  const tickets = buildTickets(state);
  cases.forEach((item) => {
    const ticket = tickets.find((candidate) => candidate.caseId === item.caseId);
    if (ticket) item.ticketId = ticket.code;
  });
  return { cases: cases.sort((left, right) => right.createdAt.localeCompare(left.createdAt)), contacts, keys, numbered };
}

/** El contacto sale enmascarado; el original solo con `revealContact`. */
export function buildTickets(state = readState()): SupportTicket[] {
  return SEED_TICKETS.map((seed) => {
    const overlay = state.tickets[seed.code];
    return {
      ...seed,
      contact: maskContact(seed.contact),
      messages: [...seed.messages, ...(overlay?.messages ?? [])],
      ...(overlay?.status ? { status: overlay.status } : {}),
      ...(overlay?.resolvedAt ? { resolvedAt: overlay.resolvedAt, updatedAt: overlay.resolvedAt } : {}),
    };
  });
}

/* ---------- Trust & Safety ---------- */

const GRAVE = /estafa|fraude|maltrato|crueld|violencia|amenaza|extors/i;

const moderationSeverity = (reasons: string[], count: number): Severity =>
  reasons.some((reason) => GRAVE.test(reason)) || count >= (getReportThreshold() || 3) ? "P1" : count > 1 ? "P2" : "P3";

type ReportedItem = Omit<ModerationItem, "id" | "severity" | "status" | "resolvedAt" | "updatedAt" | "source">;

function reported(state: AdminState, item: ReportedItem): ModerationItem {
  const id = `${item.kind}:${item.targetId}`;
  const decision = state.decisions[id];
  const resolved = !!decision && item.reportCount <= decision.reportCount;
  return {
    ...item,
    id,
    source: "community",
    severity: moderationSeverity(item.reasons, item.reportCount),
    status: resolved ? "resolved" : "open",
    ...(resolved ? { resolvedAt: decision.at } : {}),
    updatedAt: decision?.at ?? item.createdAt,
  };
}

const groupBy = <T>(items: T[], key: (item: T) => string) =>
  items.reduce((groups, item) => groups.set(key(item), [...(groups.get(key(item)) ?? []), item]), new Map<string, T[]>());

export function buildModeration(state: AdminState, sources: Pick<CaseSources, "alerts" | "reports">): ModerationItem[] {
  const now = new Date().toISOString();
  const posts = listPosts()
    .filter((post) => post.reported || post.reportReason || post.moderationHidden)
    .map((post) => reported(state, {
      kind: "post", targetId: post.id, territoryId: "la-ceja", authorId: post.authorId, authorName: post.authorName,
      excerpt: post.text, ...(post.mediaType === "image" && post.mediaUrl ? { mediaUrl: post.mediaUrl } : {}),
      reasons: [post.reportReason ?? "Sin motivo"], reportCount: post.reportCount ?? 1, hidden: !!post.moderationHidden,
      createdAt: post.updatedAt ?? post.createdAt ?? now,
    }));
  const members = listMembers();
  const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? id;
  const shorts = listShorts()
    .filter((short) => short.reportReason || short.moderationHidden)
    .map((short) => reported(state, {
      kind: "short", targetId: short.id, territoryId: "la-ceja", authorId: short.authorId, authorName: nameOf(short.authorId),
      excerpt: `${short.title}. ${short.caption}`, mediaUrl: short.thumbnailUrl,
      reasons: [short.reportReason ?? "Sin motivo"], reportCount: short.reportCount ?? 1, hidden: !!short.moderationHidden,
      createdAt: short.updatedAt,
    }));
  const suspended = new Set(listSuspensions().map((item) => item.authorId));
  const profiles = [...groupBy(listProfileReports(), (report) => report.userId)].map(([userId, list]) => reported(state, {
    kind: "profile", targetId: userId, territoryId: "la-ceja", authorId: userId, authorName: nameOf(userId),
    excerpt: `Perfil de ${nameOf(userId)}`, reasons: [...new Set(list.map((report) => report.reason))], reportCount: list.length,
    hidden: suspended.has(userId), createdAt: state.decisions[`profile:${userId}`]?.at ?? now,
  }));
  const alerts = [...groupBy(sources.reports, (report) => report.alertId)].flatMap(([alertId, list]) => {
    const alert = sources.alerts.find((item) => item.id === alertId);
    if (!alert) return [];
    return reported(state, {
      kind: "alert", targetId: alertId, territoryId: nearestTerritory(alert.coordinates), authorId: alert.userId ?? alert.authorName,
      authorName: alert.authorName, excerpt: `${alert.name} · ${alert.description}`, mediaUrl: alert.photo,
      reasons: [...new Set(list.map((report) => report.reason))], reportCount: list.length,
      hidden: alert.reviewStatus === "rejected", createdAt: list[0]!.createdAt,
    });
  });

  const threshold = getReportThreshold();
  const demo = SEED_MODERATION.map((item): ModerationItem => {
    const decision = state.decisions[item.id];
    return {
      ...item,
      hidden: decision ? decision.hidden : threshold > 0 && item.reportCount >= threshold,
      ...(decision ? { status: "resolved", resolvedAt: decision.at, updatedAt: decision.at } : {}),
    };
  });

  return [...posts, ...shorts, ...profiles, ...alerts, ...demo]
    .sort((left, right) => left.severity.localeCompare(right.severity) || right.createdAt.localeCompare(left.createdAt));
}

export const operatorName = (id: string | null) => OPERATORS.find((item) => item.id === id)?.name ?? "Sin responsable";

export const leastLoadedRescuer = (cases: OpsCase[], state: AdminState, exclude: string | null) =>
  OPERATORS
    .filter((item) => item.role === "RESCUE_OPS" && item.id !== exclude && (state.availability[item.id] ?? item.availability) !== "paused")
    .map((item) => ({ id: item.id, load: cases.filter((other) => other.status === "open" && other.assigneeId === item.id).length }))
    .sort((left, right) => left.load - right.load)[0]?.id ?? null;
