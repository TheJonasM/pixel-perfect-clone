/**
 * Sesión, RBAC, preferencias y estado persistido de la consola.
 * Al conectar Firebase: el rol sale del custom claim `role` y el estado pasa a Firestore.
 */
import { OPERATORS } from "@/data/adminSeed";
import type {
  AdminPrefs, AdminRole, AdminSession, AdminTheme, AdminViewId, AuditEntry, AutoApprovalRules, Availability,
  CaseEvent, CaseOutcome, EmergencyBroadcast, KnowledgeProposal, Operator, Sanction, ShiftHandover,
  StaffRole, TicketMessage,
} from "@/types/admin";

const STATE_KEY = "pawfinds:v1:admin:state";
const PREFS_KEY = "pawfinds:v1:admin:prefs";
const SIMULATION_KEY = "pawfinds:v1:admin:session";
export const ADMIN_CHANGE_EVENT = "pawfinds:admin-changed";

/* ---------- RBAC ---------- */

const ALL_VIEWS: AdminViewId[] = ["overview", "mywork", "cases", "support", "moderation", "b2b", "economy", "users", "rastro", "secops", "system"];

export const ROLE_VIEWS: Record<AdminRole, AdminViewId[]> = {
  SUPER_ADMIN: ALL_VIEWS,
  RESCUE_OPS: ["overview", "mywork", "cases", "support"],
  TRUST_SAFETY: ["overview", "mywork", "support", "moderation"],
  PARTNER_B2B: ["overview", "mywork", "b2b", "economy"],
  SECOPS: ["overview", "secops", "system"],
  SUPPORT_QA: ["overview", "mywork", "support", "users"],
  PUBLIC_USER: [],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super admin",
  RESCUE_OPS: "Operación de rescate",
  TRUST_SAFETY: "Trust & Safety",
  PARTNER_B2B: "Aliados B2B",
  SECOPS: "Ciberseguridad",
  SUPPORT_QA: "Soporte y QA",
  PUBLIC_USER: "Usuario público",
};

export const ADMIN_ROLES = Object.keys(ROLE_LABELS) as AdminRole[];

export const canView = (role: AdminRole, view: AdminViewId) => ROLE_VIEWS[role].includes(view);

/* ---------- Sesión ---------- */

const browser = () => typeof window !== "undefined";

const notify = () => window.dispatchEvent(new Event(ADMIN_CHANGE_EVENT));

function readSimulation(): AdminRole | null {
  if (!browser()) return null;
  const raw = window.sessionStorage.getItem(SIMULATION_KEY);
  return ADMIN_ROLES.find((role) => role === raw) ?? null;
}

export function getAdminSession(): AdminSession {
  // Preautorización local del Founder mientras no exista Firebase Auth. No es seguridad real.
  const realRole: AdminRole = "SUPER_ADMIN";
  const simulation = realRole === "SUPER_ADMIN" ? readSimulation() : null;
  const activeRole = simulation ?? realRole;
  const operatorId = OPERATORS.find((item) => item.role === activeRole)?.id ?? null;
  return { realRole, activeRole, operatorId, simulated: activeRole !== realRole };
}

export function setSimulatedRole(role: AdminRole) {
  if (getAdminSession().realRole !== "SUPER_ADMIN") throw new Error("Solo un super admin puede simular roles.");
  if (role === "SUPER_ADMIN") window.sessionStorage.removeItem(SIMULATION_KEY);
  else window.sessionStorage.setItem(SIMULATION_KEY, role);
  notify();
}

export function clearSimulation() {
  if (!browser()) return;
  window.sessionStorage.removeItem(SIMULATION_KEY);
  notify();
}

/* ---------- Preferencias ---------- */

export const DEFAULT_PREFS: AdminPrefs = { theme: "dark", sidebarCollapsed: false, period: "7d", territory: "global" };

export function getAdminPrefs(): AdminPrefs {
  if (!browser()) return DEFAULT_PREFS;
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<AdminPrefs>) };
  } catch (error) {
    console.error("Preferencias de la consola no válidas; se usan las predeterminadas.", error);
    return DEFAULT_PREFS;
  }
}

export function saveAdminPrefs(changes: Partial<AdminPrefs>): AdminPrefs {
  const prefs = { ...getAdminPrefs(), ...changes };
  window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  return prefs;
}

export function applyOpsTheme(theme: AdminTheme | null) {
  if (theme) document.documentElement.dataset["opsTheme"] = theme;
  else delete document.documentElement.dataset["opsTheme"];
}

/** Se ejecuta en el <head> para que /admin no parpadee antes de hidratar. */
export const OPS_THEME_BOOT_SCRIPT = `if(/^\\/admin(\\/|$)/.test(location.pathname)){var t='dark';try{if(JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}').theme==='light')t='light'}catch(e){}document.documentElement.dataset.opsTheme=t}`;

/* ---------- Estado persistido ---------- */

export interface CaseOverlay {
  /** `undefined` sigue la fuente, `null` fuerza el caso abierto (reabierto). */
  closure?: { at: string; outcome?: CaseOutcome; note: string } | null;
  assigneeId?: string | null;
  partnerId?: string | null;
  approval?: "approved" | "rejected";
  approvalMode?: "manual" | "auto";
  reopenedCount?: number;
  autoReassigned?: boolean;
  events?: CaseEvent[];
  updatedAt?: string;
}

export interface TicketOverlay {
  status?: "resolved";
  resolvedAt?: string;
  messages?: TicketMessage[];
}

export interface AdminState {
  nextCase: number;
  caseNumbers: Record<string, number>;
  cases: Record<string, CaseOverlay>;
  tickets: Record<string, TicketOverlay>;
  /** Decisión sobre un reporte y cuántos reportes tenía al tomarla. */
  decisions: Record<string, { hidden: boolean; reportCount: number; at: string }>;
  availability: Record<string, Availability>;
  sanctions: Sanction[];
  audit: AuditEntry[];
  handovers: ShiftHandover[];
  proposals: KnowledgeProposal[];
  broadcasts: EmergencyBroadcast[];
  approvalRules: AutoApprovalRules;
}

const defaultState = (): AdminState => ({
  nextCase: 1001,
  caseNumbers: {},
  cases: {},
  tickets: {},
  decisions: {},
  availability: {},
  sanctions: [],
  audit: [],
  handovers: [],
  proposals: [],
  broadcasts: [],
  approvalRules: {
    autoApproveVerifiedLevel3: true,
    maxRiskScore: 30,
    requireVerifiedPhoneForUrgent: true,
    autoReassignOnSlaBreach: false,
  },
});

export function readState(): AdminState {
  if (!browser()) return defaultState();
  const raw = window.localStorage.getItem(STATE_KEY);
  if (!raw) return defaultState();
  try {
    return { ...defaultState(), ...(JSON.parse(raw) as Partial<AdminState>) };
  } catch (error) {
    throw new Error("El estado guardado de la consola no es válido.", { cause: error });
  }
}

export function writeState(state: AdminState, { silent = false } = {}) {
  window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  if (!silent) notify();
}

/* ---------- Auditoría ---------- */

export const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const stamp = (prefix: string, territoryId = "global") => {
  const now = new Date().toISOString();
  return { id: newId(prefix), territoryId, createdAt: now, updatedAt: now };
};

export function activeOperator(): Operator {
  const { operatorId } = getAdminSession();
  const operator = OPERATORS.find((item) => item.id === operatorId);
  if (!operator) throw new Error("Tu rol no tiene acceso a la consola.");
  return operator;
}

export interface AuditInput {
  action: string;
  target: string;
  detail: string;
  caseId?: string;
  territoryId?: string;
}

export function appendAudit(state: AdminState, { territoryId, ...input }: AuditInput, system?: string) {
  const session = getAdminSession();
  state.audit = [
    {
      ...stamp("audit", territoryId),
      ...input,
      actorName: system ?? activeOperator().name,
      actorRole: system ? ("SYSTEM" as const) : session.activeRole,
    },
    ...state.audit,
  ].slice(0, 300);
}

/** Lanza si el rol activo no puede operar esa vista. */
export function assertCan(...views: AdminViewId[]): StaffRole {
  const { activeRole } = getAdminSession();
  if (activeRole === "PUBLIC_USER" || !views.some((view) => canView(activeRole, view))) {
    throw new Error("Tu rol no permite esta acción.");
  }
  return activeRole;
}

/** Carga, modifica, audita y guarda en un solo paso. */
export function commit(change: (state: AdminState) => AuditInput | AuditInput[]) {
  const state = readState();
  const entries = change(state);
  (Array.isArray(entries) ? entries : [entries]).forEach((entry) => appendAudit(state, entry));
  writeState(state);
}
