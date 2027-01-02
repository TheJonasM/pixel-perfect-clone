/** Fachada de PawFinds Core: lectura de la consola y acciones con RBAC y auditoría. */
import {
  B2B_ACCOUNTS, CAMPAIGNS, COSTS, LEGAL_RECORDS, OPERATORS, RASTRO_STATS, SECURITY_EVENTS, SEED_SANCTIONS,
} from "@/data/adminSeed";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import { appendAudit, readState, writeState, type AdminState } from "@/services/adminCore";
import { buildHealth, buildKpis, inScope } from "@/services/adminMetrics";
import {
  buildCases, buildModeration, buildTickets, leastLoadedRescuer, maskContact, operatorName, type CaseSources,
} from "@/services/adminSources";
import { getAlerts, getCommunitySightings, listSuspiciousAlertReports, setAlertReviewStatus } from "@/services/alertsService";
import { getReportThreshold, listPosts, listShorts } from "@/services/communityService";
import { listPartnerApplications, ORGANIZATIONS } from "@/services/organizationsService";
import { listPets } from "@/services/petsService";
import { getStoredAccounts } from "@/services/userService";
import type {
  AdminSnapshot, BridgeData, ModuleHealth, OpsCase, PeriodId, TerritoryScope, UserRecord,
} from "@/types/admin";

export * from "@/services/adminCore";
export * from "@/services/adminActions";
export { formatCOP, inScope, isException, periodStart, PERIOD_DAYS } from "@/services/adminMetrics";

/** Un módulo que falla se reporta en «Salud de módulos» sin tumbar la consola. */
async function probe<T>(modules: ModuleHealth[], id: string, name: string, read: () => T | Promise<T>, fallback: T, detail: (value: T) => string) {
  try {
    const value = await read();
    modules.push({ id, name, severity: "OK", detail: detail(value) });
    return value;
  } catch (error) {
    modules.push({ id, name, severity: "P1", detail: error instanceof Error ? error.message : "No responde" });
    return fallback;
  }
}

export async function loadSources(modules: ModuleHealth[] = []): Promise<CaseSources> {
  const alerts = await probe(modules, "alerts", "Alertas", getAlerts, [], (items) => `${items.length} registros`);
  const pets = await probe(modules, "pets", "Mascotas y GPS", listPets, [], (items) => `${items.length} mascotas`);
  const sightings = (await Promise.all(alerts.map((alert) => getCommunitySightings(alert.id)))).flat();
  return { alerts, pets, sightings, reports: listSuspiciousAlertReports() };
}

/** Motor de Confianza: aplica las reglas Zero-Touch. Devuelve las alertas a publicar tras guardar. */
function runAutomations(state: AdminState, cases: OpsCase[], keys: Map<string, string>) {
  const rules = state.approvalRules;
  const approvedAlerts: string[] = [];
  let changed = false;
  for (const item of cases) {
    if (item.status !== "open") continue;
    const key = keys.get(item.caseId)!;
    const overlay = (state.cases[key] ??= {});
    const now = new Date().toISOString();
    const urgent = item.urgency === "high" || item.urgency === "critical";
    if (
      rules.autoApproveVerifiedLevel3 && item.approval === "pending" && item.trustLevel === 3 &&
      item.riskScore <= rules.maxRiskScore && (!rules.requireVerifiedPhoneForUrgent || !urgent || item.phoneVerified)
    ) {
      Object.assign(overlay, { approval: "approved", approvalMode: "auto", updatedAt: now });
      overlay.events = [...(overlay.events ?? []), { id: `${key}-auto`, at: now, label: "Auto-aprobado", actor: "Motor de Confianza" }];
      item.approval = "approved";
      item.approvalMode = "auto";
      appendAudit(state, { action: "Auto-aprobó", target: item.caseId, detail: `Nivel 3, riesgo ${item.riskScore}`, caseId: item.caseId, territoryId: item.territoryId }, "Motor de Confianza");
      if (item.source === "alert") approvedAlerts.push(item.sourceId);
      changed = true;
    }
    if (rules.autoReassignOnSlaBreach && !overlay.autoReassigned && item.slaDueAt < now) {
      const next = leastLoadedRescuer(cases, state, item.assigneeId);
      if (!next) continue;
      Object.assign(overlay, { assigneeId: next, autoReassigned: true, updatedAt: now });
      overlay.events = [...(overlay.events ?? []), { id: `${key}-sla`, at: now, label: `SLA vencido: reasignado a ${operatorName(next)}`, actor: "Motor de Confianza" }];
      item.assigneeId = next;
      appendAudit(state, { action: "Reasignó por SLA", target: item.caseId, detail: operatorName(next), caseId: item.caseId, territoryId: item.territoryId }, "Motor de Confianza");
      changed = true;
    }
  }
  return { changed, approvedAlerts };
}

function buildUsers(): UserRecord[] {
  const demo = [
    ["u-valentina", "Valentina Ríos", "valentina@correo.co", "+57 300 555 8421", 3, "la-ceja"],
    ["u-catalina", "Catalina Vélez", "catalina@correo.co", "+57 310 555 2290", 2, "el-retiro"],
    ["u-esteban", "Esteban Cano", "esteban@correo.co", "+57 312 555 7730", 1, "medellin"],
    ["u-juan", "Juan Pablo Mejía", "juanpablo@correo.co", "+57 301 555 1180", 2, "la-ceja"],
  ] as const;
  const seeded = demo.map(([id, displayName, email, phone, trustTier, territoryId]): UserRecord => ({
    id, territoryId, createdAt: "2026-03-01T12:00:00.000Z", updatedAt: "2026-03-01T12:00:00.000Z",
    displayName, contact: maskContact({ email, phone }), trustTier, verified: trustTier > 1,
  }));
  const local = getStoredAccounts().map(({ profile }): UserRecord => ({
    id: profile.uid, territoryId: "la-ceja", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    displayName: profile.displayName, contact: maskContact({ email: profile.email, phone: profile.phone ?? "" }),
    trustTier: profile.verified ? 3 : 2, verified: !!profile.verified,
  }));
  return [...local, ...seeded];
}

function buildBridge(cases: OpsCase[], sources: CaseSources, applications: number, users: UserRecord[]): BridgeData {
  const devices = sources.pets.flatMap((pet) => (pet.gpsDevice
    ? [{ id: pet.gpsDevice.id, territoryId: "la-ceja", createdAt: pet.createdAt, updatedAt: pet.gpsDevice.lastSeenAt, serial: pet.gpsDevice.serialOrImei, petName: pet.name, status: pet.gpsDevice.status, batteryPct: pet.gpsDevice.batteryPct }]
    : []));
  const territories = MOCK_TERRITORIES.filter((item) => ["la-ceja", "rionegro", "el-retiro", "medellin", "bogota"].includes(item.id)).map((item) => ({
    id: item.id, territoryId: item.id, createdAt: "2026-01-01T05:00:00.000Z", updatedAt: new Date().toISOString(),
    name: item.name, timezone: "America/Bogota", currency: "COP" as const,
    openCases: cases.filter((other) => other.status === "open" && other.territoryId === item.id).length,
    allies: B2B_ACCOUNTS.filter((account) => account.territoryId === item.id).length,
  }));
  return { accounts: B2B_ACCOUNTS, applications, campaigns: CAMPAIGNS, costs: COSTS, devices, users, territories, rastro: RASTRO_STATS, security: SECURITY_EVENTS, legal: LEGAL_RECORDS };
}

export async function getAdminSnapshot(period: PeriodId, territory: TerritoryScope): Promise<AdminSnapshot> {
  const modules: ModuleHealth[] = [];
  const sources = await loadSources(modules);
  await probe(modules, "community", "Comunidad", () => listPosts().length + listShorts().length, 0, (count) => `${count} publicaciones`);
  const applications = await probe(modules, "orgs", "Organizaciones", () => listPartnerApplications().length, 0,
    (count) => `${ORGANIZATIONS.length} aliados · ${count} solicitudes`);
  const users = await probe(modules, "users", "Cuentas", buildUsers, [], (items) => `${items.length} usuarios`);
  modules.push({ id: "rastro", name: "Rastro (demo)", severity: "OK", detail: "Serie simulada, sin modelo conectado" });

  // De aquí en adelante todo es síncrono: leer, automatizar y guardar no se puede intercalar.
  const state = readState();
  const { cases, keys, numbered } = buildCases(state, sources);
  const automations = runAutomations(state, cases, keys);
  if (numbered || automations.changed) writeState(state, { silent: true });
  automations.approvedAlerts.forEach((id) => void setAlertReviewStatus(id, "approved"));

  const tickets = buildTickets(state);
  const moderation = await probe(modules, "moderation", "Trust & Safety", () => buildModeration(state, sources), [],
    (items) => `${items.filter((item) => item.status === "open").length} reportes abiertos`);
  const offline = sources.pets.filter((pet) => pet.gpsDevice?.status === "offline").length;
  if (offline) modules.push({ id: "fleet", name: "Flota Live", severity: "P2", detail: `${offline} dispositivos sin señal` });

  const threshold = getReportThreshold();
  return {
    generatedAt: new Date().toISOString(),
    operators: OPERATORS.map((item) => ({ ...item, availability: state.availability[item.id] ?? item.availability })),
    cases,
    tickets,
    moderation,
    sanctions: [...state.sanctions, ...SEED_SANCTIONS],
    moderationRule: { autoHideEnabled: threshold > 0, threshold: threshold || 3 },
    approvalRules: state.approvalRules,
    audit: state.audit,
    handovers: state.handovers,
    proposals: state.proposals,
    broadcasts: state.broadcasts,
    bridge: buildBridge(cases, sources, applications, users),
    kpis: buildKpis({ period, territory, cases, tickets, moderation, security: SECURITY_EVENTS, accounts: B2B_ACCOUNTS, rastro: RASTRO_STATS }),
    health: buildHealth(cases.filter((item) => inScope(territory, item.territoryId))),
    modules,
  };
}
