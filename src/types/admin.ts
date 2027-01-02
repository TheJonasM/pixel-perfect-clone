/** Contratos normalizados de PawFinds Core. Cada registro mapea 1:1 a un documento de Firestore. */

export type StaffRole = "SUPER_ADMIN" | "RESCUE_OPS" | "TRUST_SAFETY" | "PARTNER_B2B" | "SECOPS" | "SUPPORT_QA";
/** Valor del custom claim `role` en Firebase Auth. */
export type AdminRole = StaffRole | "PUBLIC_USER";

export type AdminViewId =
  | "overview" | "mywork" | "cases" | "support"
  | "moderation" | "b2b" | "economy" | "users"
  | "rastro" | "secops" | "system";

export type Severity = "P1" | "P2" | "P3" | "OK";
export type PeriodId = "today" | "7d" | "30d" | "quarter";
export type TerritoryScope = "global" | "la-ceja" | "oriente" | "medellin";
export type Currency = "COP";
export type AdminTheme = "dark" | "light";
export type Availability = "available" | "in_rescue" | "paused";

export interface AdminRecord {
  id: string;
  territoryId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Money {
  amount: number;
  currency: Currency;
}

export interface AdminPrefs {
  theme: AdminTheme;
  sidebarCollapsed: boolean;
  period: PeriodId;
  territory: TerritoryScope;
}

export interface Operator extends AdminRecord {
  name: string;
  role: StaffRole;
  email: string;
  timezone: string;
  availability: Availability;
  capacity: number;
}

export interface AdminSession {
  realRole: AdminRole;
  activeRole: AdminRole;
  simulated: boolean;
  operatorId: string | null;
}

export interface ContactMask {
  email: string;
  phone: string;
}

/* ---------- Casos ---------- */

export type CaseSource = "alert" | "live_rescue" | "demo";
export type CaseStatus = "open" | "closed";
export type ApprovalState = "pending" | "approved" | "rejected";
export type CaseOutcome = "reunited" | "false_report" | "duplicate" | "no_contact" | "withdrawn" | "unresolved";
export type CaseUrgency = "low" | "medium" | "high" | "critical";

export interface CaseEvent {
  id: string;
  at: string;
  label: string;
  actor: string;
}

export interface CaseSighting {
  id: string;
  at: string;
  place: string;
  note: string;
}

export interface OpsCase extends AdminRecord {
  caseId: string;
  source: CaseSource;
  sourceId: string;
  title: string;
  petName: string;
  species: string;
  zone: string;
  description: string;
  photo?: string;
  reporterName: string;
  contact: ContactMask;
  phoneVerified: boolean;
  trustLevel: 1 | 2 | 3;
  riskScore: number;
  urgency: CaseUrgency;
  severity: Severity;
  approval: ApprovalState;
  approvalMode?: "manual" | "auto";
  status: CaseStatus;
  outcome?: CaseOutcome;
  closedAt?: string;
  reopenedCount: number;
  assigneeId: string | null;
  partnerId: string | null;
  device: string | null;
  ticketId?: string;
  estimatedCost: Money;
  slaDueAt: string;
  duplicateOf?: string;
  sightings: CaseSighting[];
  events: CaseEvent[];
  isDemo: boolean;
}

export interface AutoApprovalRules {
  autoApproveVerifiedLevel3: boolean;
  maxRiskScore: number;
  requireVerifiedPhoneForUrgent: boolean;
  autoReassignOnSlaBreach: boolean;
}

export interface EmergencyBroadcast extends AdminRecord {
  scope: TerritoryScope;
  message: string;
  authorName: string;
}

/* ---------- Mesa de apoyo ---------- */

export type TicketQueue = "rescue_p1" | "qr_support" | "b2b" | "fraud";
export type EscalationReason = "emergency" | "human_requested" | "low_confidence" | "possible_scam";

export interface TicketMessage {
  id: string;
  author: "rastro" | "user" | "operator";
  authorName: string;
  text: string;
  at: string;
  internal: boolean;
}

export interface TicketPet {
  name: string;
  pawfindsId: string;
  qrActive: boolean;
  liveGps: boolean;
}

export interface SupportTicket extends AdminRecord {
  code: string;
  caseId?: string;
  queue: TicketQueue;
  reason: EscalationReason;
  severity: Severity;
  subject: string;
  userName: string;
  contact: ContactMask;
  trustTier: 1 | 2 | 3;
  pets: TicketPet[];
  handoff: string[];
  draft: string;
  messages: TicketMessage[];
  status: "open" | "resolved";
  assigneeId: string | null;
  slaDueAt: string;
  resolvedAt?: string;
}

export interface KnowledgeProposal extends AdminRecord {
  ticketId: string;
  title: string;
  answer: string;
  status: "pending_review";
  authorName: string;
}

export interface ShiftHandover extends AdminRecord {
  fromId: string;
  toId: string;
  note: string;
  acknowledgedAt?: string;
}

/* ---------- Trust & Safety ---------- */

export type ContentKind = "post" | "short" | "profile" | "alert";
export type SanctionAction = "dismiss" | "hide" | "warn" | "suspend_7d" | "suspend_permanent";
export type SanctionReason = "spam" | "scam" | "abuse" | "animal_cruelty" | "false_info" | "privacy" | "no_violation";

export interface ModerationItem extends AdminRecord {
  kind: ContentKind;
  targetId: string;
  source: "community" | "demo";
  authorId: string;
  authorName: string;
  excerpt: string;
  mediaUrl?: string;
  reasons: string[];
  reportCount: number;
  severity: Severity;
  hidden: boolean;
  status: "open" | "resolved";
  resolvedAt?: string;
}

export interface Sanction extends AdminRecord {
  itemId: string;
  authorId: string;
  authorName: string;
  action: SanctionAction;
  reason: SanctionReason;
  note: string;
  actorName: string;
  expiresAt?: string;
}

export interface ModerationRule {
  autoHideEnabled: boolean;
  threshold: number;
}

/* ---------- Auditoría ---------- */

export interface AuditEntry extends AdminRecord {
  actorName: string;
  actorRole: AdminRole | "SYSTEM";
  action: string;
  target: string;
  detail: string;
  caseId?: string;
}

/* ---------- Contratos puente (Sesión B) ---------- */

export interface B2BAccount extends AdminRecord {
  organizationId: string;
  name: string;
  plan: "Aliado" | "Pro" | "Red";
  mrr: Money;
  overdue: Money;
  status: "active" | "overdue" | "trial";
}

export interface AdCampaign extends AdminRecord {
  advertiser: string;
  title: string;
  budget: Money;
  impressions: number;
  clicks: number;
  status: "running" | "paused" | "in_review";
}

export interface CostLine extends AdminRecord {
  concept: string;
  category: "rescue" | "infrastructure" | "ai" | "hardware" | "people";
  monthly: Money;
}

export interface FleetDevice extends AdminRecord {
  serial: string;
  petName: string;
  status: "online" | "offline" | "unlinked";
  batteryPct: number;
}

export interface UserRecord extends AdminRecord {
  displayName: string;
  contact: ContactMask;
  trustTier: 1 | 2 | 3;
  verified: boolean;
}

export interface TerritoryRecord extends AdminRecord {
  name: string;
  timezone: string;
  currency: Currency;
  openCases: number;
  allies: number;
}

export interface RastroDailyStat extends AdminRecord {
  conversations: number;
  contained: number;
  escalated: number;
}

export interface SecurityEvent extends AdminRecord {
  title: string;
  severity: Severity;
  origin: string;
  status: "open" | "contained";
  resolvedAt?: string;
}

export interface LegalRecord extends AdminRecord {
  title: string;
  kind: "policy" | "data_request" | "system";
  owner: string;
  status: "ok" | "pending";
  dueAt: string;
}

export interface BridgeData {
  accounts: B2BAccount[];
  applications: number;
  campaigns: AdCampaign[];
  costs: CostLine[];
  devices: FleetDevice[];
  users: UserRecord[];
  territories: TerritoryRecord[];
  rastro: RastroDailyStat[];
  security: SecurityEvent[];
  legal: LegalRecord[];
}

/* ---------- Centro de mando ---------- */

export interface KpiDrill {
  view: AdminViewId;
  filter?: string;
}

export interface Kpi {
  id: "active" | "rescues" | "rastro" | "p1" | "cost" | "mrr";
  label: string;
  value: string;
  secondary: string;
  comparison: string;
  direction: "up" | "down" | "flat";
  good: boolean;
  series: number[];
  formula: string;
  source: string;
  drills: KpiDrill[];
}

export interface DataHealthIssue {
  id: string;
  kind: "unassigned" | "duplicate" | "no_outcome";
  caseId: string;
  title: string;
  severity: Severity;
}

export interface ModuleHealth {
  id: string;
  name: string;
  severity: Severity;
  detail: string;
}

export interface AdminSnapshot {
  generatedAt: string;
  operators: Operator[];
  cases: OpsCase[];
  tickets: SupportTicket[];
  moderation: ModerationItem[];
  sanctions: Sanction[];
  moderationRule: ModerationRule;
  approvalRules: AutoApprovalRules;
  audit: AuditEntry[];
  handovers: ShiftHandover[];
  proposals: KnowledgeProposal[];
  broadcasts: EmergencyBroadcast[];
  bridge: BridgeData;
  kpis: Kpi[];
  health: DataHealthIssue[];
  modules: ModuleHealth[];
}
