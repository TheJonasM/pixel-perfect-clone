/** Datos demo de la consola, relativos a la hora actual para que las comparaciones tengan sentido. */
import type {
  AdCampaign, B2BAccount, CaseOutcome, CaseUrgency, CostLine, LegalRecord, ModerationItem, Operator,
  RastroDailyStat, Sanction, SecurityEvent, SupportTicket,
} from "@/types/admin";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();
const cop = (amount: number) => ({ amount, currency: "COP" as const });
const record = (id: string, territoryId: string, ageMs: number) => ({ id, territoryId, createdAt: ago(ageMs), updatedAt: ago(ageMs) });

const operator = (id: string, name: string, role: Operator["role"], capacity: number, availability: Operator["availability"] = "available"): Operator => ({
  ...record(id, "la-ceja", 200 * DAY),
  name, role, capacity, availability,
  email: `${id.replace("op-", "")}@pawfinds.app`,
  timezone: "America/Bogota",
});

export const OPERATORS: Operator[] = [
  operator("op-founder", "Founder", "SUPER_ADMIN", 4),
  operator("op-mariana", "Mariana Ospina", "RESCUE_OPS", 4, "in_rescue"),
  operator("op-santiago", "Santiago Uribe", "RESCUE_OPS", 4),
  operator("op-laura", "Laura Gil", "TRUST_SAFETY", 5),
  operator("op-andres", "Andrés Zapata", "PARTNER_B2B", 5),
  operator("op-nicolas", "Nicolás Roa", "SECOPS", 3),
  operator("op-sofia", "Sofía Henao", "SUPPORT_QA", 6),
];

export interface SeedCase {
  number: number;
  petName: string;
  species: string;
  territoryId: string;
  zone: string;
  reporterName: string;
  description: string;
  urgency: CaseUrgency;
  createdAt: string;
  trustLevel: 1 | 2 | 3;
  riskScore: number;
  phoneVerified: boolean;
  approval: "pending" | "approved";
  assigneeId: string | null;
  closedAt?: string;
  outcome?: CaseOutcome;
  reopenedCount?: number;
}

const openCase = (number: number, ageHours: number, data: Omit<SeedCase, "number" | "createdAt">): SeedCase =>
  ({ number, createdAt: ago(ageHours * HOUR), ...data });

const OPEN_SEEDS: SeedCase[] = [
  openCase(981, 1, { petName: "Kira", species: "Perro", territoryId: "rionegro", zone: "Rionegro · San Antonio", reporterName: "Clínica Oriente 24/7", description: "Husky ingresada por urgencias sin tutor identificado.", urgency: "high", trustLevel: 3, riskScore: 12, phoneVerified: true, approval: "pending", assigneeId: null }),
  openCase(982, 3, { petName: "Rex", species: "Perro", territoryId: "medellin", zone: "Medellín · Laureles", reporterName: "Cuenta nueva", description: "Se ofrece recompensa, escribir por fuera de la app.", urgency: "critical", trustLevel: 1, riskScore: 78, phoneVerified: false, approval: "pending", assigneeId: null }),
  openCase(983, 30, { petName: "Luna", species: "Perro", territoryId: "la-ceja", zone: "La Ceja · Parque Principal", reporterName: "Vecino del parque", description: "Vi una perrita clara con collar rosado cerca del parque.", urgency: "medium", trustLevel: 2, riskScore: 34, phoneVerified: true, approval: "approved", assigneeId: "op-santiago" }),
  openCase(984, 52, { petName: "Simba", species: "Gato", territoryId: "el-retiro", zone: "El Retiro · Centro", reporterName: "Catalina Vélez", description: "Volvió a salir después de haber sido entregado.", urgency: "high", trustLevel: 2, riskScore: 20, phoneVerified: true, approval: "approved", assigneeId: "op-mariana", reopenedCount: 1 }),
];

const CLOSED_WITHOUT_OUTCOME: SeedCase = {
  ...openCase(985, 70, { petName: "Toffee", species: "Perro", territoryId: "la-ceja", zone: "La Ceja · Payuco", reporterName: "Marcela Ríos", description: "Cerrado durante un relevo sin registrar resultado.", urgency: "medium", trustLevel: 2, riskScore: 15, phoneVerified: true, approval: "approved", assigneeId: "op-mariana" }),
  closedAt: ago(20 * HOUR),
};

const HISTORY_TERRITORIES = ["la-ceja", "rionegro", "la-ceja", "medellin", "el-retiro", "la-ceja", "medellin", "bogota"];
const HISTORY_NAMES = ["Nube", "Bimba", "Tango", "Olivia", "Zeus", "Mota", "Frida", "Apolo", "Kiwi", "Duque"];
const HISTORY_OUTCOMES: CaseOutcome[] = ["reunited", "reunited", "reunited", "no_contact", "reunited", "unresolved", "reunited", "false_report"];
const URGENCIES: CaseUrgency[] = ["low", "medium", "high", "medium", "critical"];

/** Dos casos cerrados cada tres días durante medio año. */
const HISTORY: SeedCase[] = Array.from({ length: 120 }, (_, index): SeedCase => {
  const closedAge = (index * 1.5 + 0.2) * DAY;
  const duration = (4 + ((index * 13) % 60)) * HOUR;
  return {
    number: 860 - index,
    petName: HISTORY_NAMES[index % HISTORY_NAMES.length]!,
    species: index % 3 === 0 ? "Gato" : "Perro",
    territoryId: HISTORY_TERRITORIES[index % HISTORY_TERRITORIES.length]!,
    zone: "Caso histórico",
    reporterName: "Tutor demo",
    description: "Caso histórico de demostración.",
    urgency: URGENCIES[index % URGENCIES.length]!,
    createdAt: ago(closedAge + duration),
    closedAt: ago(closedAge),
    outcome: HISTORY_OUTCOMES[index % HISTORY_OUTCOMES.length]!,
    trustLevel: 2,
    riskScore: 10,
    phoneVerified: true,
    approval: "approved",
    assigneeId: index % 2 ? "op-mariana" : "op-santiago",
  };
});

export const SEED_CASES: SeedCase[] = [...OPEN_SEEDS, CLOSED_WITHOUT_OUTCOME, ...HISTORY];

/** Contacto privado: solo sale del servicio mediante `revealContact`. */
export const DEMO_CONTACT = (seed: number) => ({
  email: `tutor${seed}@correo.co`,
  phone: `+57 30${seed % 10} 555 ${String(1000 + ((seed * 37) % 9000))}`,
});

const message = (id: string, author: "rastro" | "user", authorName: string, text: string, ageMinutes: number) =>
  ({ id, author, authorName, text, at: ago(ageMinutes * 60_000), internal: false });

type SeedTicket = Omit<SupportTicket, "contact" | "severity" | "status" | "slaDueAt" | "id" | "createdAt" | "updatedAt"> & {
  severity: SupportTicket["severity"];
  ageMinutes: number;
  slaMinutes: number;
};

const ticket = ({ ageMinutes, slaMinutes, ...data }: SeedTicket, index: number): SupportTicket => ({
  ...record(data.code, data.territoryId, ageMinutes * 60_000),
  ...data,
  contact: DEMO_CONTACT(40 + index),
  status: "open",
  slaDueAt: ahead((slaMinutes - ageMinutes) * 60_000),
});

export const SEED_TICKETS: SupportTicket[] = [
  ticket({
    code: "TCK-301", caseId: "CASE-0984", territoryId: "el-retiro", queue: "rescue_p1", reason: "emergency", severity: "P1",
    subject: "Simba volvió a escaparse", userName: "Catalina Vélez", trustTier: 2, assigneeId: "op-mariana", ageMinutes: 12, slaMinutes: 30,
    pets: [{ name: "Simba", pawfindsId: "PF-5521", qrActive: true, liveGps: false }],
    handoff: ["El gato salió hace 20 minutos cerca del parque de El Retiro.", "Ya se revisó la cuadra sin resultado; tiene placa QR activa.", "Pide que un operador active la red de vecinos."],
    draft: "Hola Catalina, ya estoy con tu caso. Voy a avisar a la red cercana; cuéntame por dónde lo viste por última vez.",
    messages: [
      message("m1", "user", "Catalina Vélez", "Simba se volvió a salir, ayuda por favor.", 12),
      message("m2", "rastro", "Rastro", "Entiendo la urgencia. ¿Hace cuánto salió y en qué dirección?", 11),
      message("m3", "user", "Catalina Vélez", "Hace 20 minutos, hacia el parque.", 10),
    ],
  }, 0),
  ticket({
    code: "TCK-302", territoryId: "la-ceja", queue: "qr_support", reason: "human_requested", severity: "P3",
    subject: "La placa QR no abre el perfil", userName: "Juan Pablo Mejía", trustTier: 2, assigneeId: "op-sofia", ageMinutes: 95, slaMinutes: 480,
    pets: [{ name: "Max", pawfindsId: "PF-1180", qrActive: false, liveGps: false }],
    handoff: ["La placa física está rayada y el lector no la reconoce.", "El perfil público está desactivado en su cuenta.", "Pidió hablar con una persona."],
    draft: "Hola Juan Pablo, revisé tu placa: activa el perfil público y te envío el código para reimprimirla.",
    messages: [
      message("m1", "user", "Juan Pablo Mejía", "Escaneo la placa y no sale nada.", 95),
      message("m2", "rastro", "Rastro", "Probemos activando el perfil público desde Mis mascotas.", 93),
      message("m3", "user", "Juan Pablo Mejía", "Prefiero que me ayude alguien, por favor.", 90),
    ],
  }, 1),
  ticket({
    code: "TCK-303", territoryId: "rionegro", queue: "b2b", reason: "low_confidence", severity: "P3",
    subject: "Factura duplicada del plan Pro", userName: "Hospital Veterinario Oriente", trustTier: 3, assigneeId: "op-andres", ageMinutes: 240, slaMinutes: 1440,
    pets: [],
    handoff: ["El aliado reporta dos cobros del mismo periodo.", "Rastro no tiene acceso a facturación para confirmarlo.", "Solicita nota crédito si aplica."],
    draft: "Hola, estamos validando los dos cargos. Hoy mismo te confirmo y, si aplica, emitimos la nota crédito.",
    messages: [
      message("m1", "user", "Administración Oriente", "Nos llegaron dos facturas de este mes.", 240),
      message("m2", "rastro", "Rastro", "Voy a escalarlo al equipo de aliados para revisar tu facturación.", 238),
    ],
  }, 2),
  ticket({
    code: "TCK-304", caseId: "CASE-0982", territoryId: "medellin", queue: "fraud", reason: "possible_scam", severity: "P1",
    subject: "Piden dinero para devolver a Rex", userName: "Esteban Cano", trustTier: 1, assigneeId: null, ageMinutes: 40, slaMinutes: 60,
    pets: [{ name: "Rex", pawfindsId: "PF-7730", qrActive: true, liveGps: false }],
    handoff: ["Un tercero exige una consignación antes de mostrar a la mascota.", "No envió foto verificable ni la marca secreta.", "El tutor aún no ha pagado."],
    draft: "Esteban, no hagas ningún pago. Pídele una foto con la marca secreta; nosotros revisamos la cuenta que te escribió.",
    messages: [
      message("m1", "user", "Esteban Cano", "Me piden 300 mil para devolverme a Rex.", 40),
      message("m2", "rastro", "Rastro", "No envíes dinero todavía. Estoy pasando tu caso al equipo de seguridad.", 39),
    ],
  }, 3),
];

const demoItem = (item: Omit<ModerationItem, "createdAt" | "updatedAt" | "source" | "hidden" | "status">, ageHours: number): ModerationItem => ({
  ...item,
  createdAt: ago(ageHours * HOUR),
  updatedAt: ago(ageHours * HOUR),
  source: "demo",
  hidden: false,
  status: "open",
});

export const SEED_MODERATION: ModerationItem[] = [
  demoItem({ id: "demo:mod-1", targetId: "mod-1", kind: "post", territoryId: "medellin", authorId: "demo-scammer", authorName: "Mascotas Express", excerpt: "Cachorros a domicilio, paga el 50% por adelantado y te los enviamos hoy.", reasons: ["Posible estafa", "Venta de animales"], reportCount: 5, severity: "P1" }, 5),
  demoItem({ id: "demo:mod-2", targetId: "mod-2", kind: "post", territoryId: "la-ceja", authorId: "demo-neighbor", authorName: "Vecino molesto", excerpt: "La próxima vez que ese perro ladre ya verán lo que hago.", reasons: ["Amenaza contra animales"], reportCount: 2, severity: "P2" }, 26),
  demoItem({ id: "demo:mod-3", targetId: "mod-3", kind: "profile", territoryId: "rionegro", authorId: "demo-promo", authorName: "Ofertas Oriente", excerpt: "Perfil que publica enlaces promocionales repetidos.", reasons: ["Spam"], reportCount: 1, severity: "P3" }, 49),
];

export const SEED_SANCTIONS: Sanction[] = [
  { ...record("sanction-seed-1", "medellin", 40 * DAY), itemId: "demo:old-1", authorId: "demo-scammer", authorName: "Mascotas Express", action: "warn", reason: "scam", note: "Primer aviso por solicitar anticipos.", actorName: "Laura Gil" },
];

export const B2B_ACCOUNTS: B2BAccount[] = ([
  ["org-huellas", "Clínica Veterinaria Huellas La Ceja", "Pro", 320_000, 0, "active", "la-ceja"],
  ["org-oriente-24", "Hospital Veterinario Oriente 24/7", "Red", 690_000, 0, "active", "rionegro"],
  ["org-velvet", "Spa Canino Velvet Paws", "Aliado", 150_000, 150_000, "overdue", "la-ceja"],
  ["org-petmarket", "PetMarket La Ceja", "Pro", 320_000, 640_000, "overdue", "la-ceja"],
  ["org-bosque", "Guardería Bosque Feliz", "Aliado", 150_000, 0, "active", "el-retiro"],
  ["org-san-lucas", "Clínica Felina San Lucas", "Pro", 320_000, 0, "trial", "medellin"],
] as const).map(([organizationId, name, plan, mrr, overdue, status, territoryId]) => ({
  ...record(`b2b-${organizationId}`, territoryId, 120 * DAY),
  organizationId, name, plan, status, mrr: cop(mrr), overdue: cop(overdue),
}));

/** Factor del MRR de los seis últimos meses respecto al actual. */
export const MRR_TREND = [0.62, 0.7, 0.74, 0.83, 0.91, 1];

export const CAMPAIGNS: AdCampaign[] = [
  { ...record("ad-1", "la-ceja", 12 * DAY), advertiser: "Huellas La Ceja", title: "Vacunación de temporada", budget: cop(400_000), impressions: 18_420, clicks: 612, status: "running" },
  { ...record("ad-2", "rionegro", 5 * DAY), advertiser: "Oriente 24/7", title: "Urgencias sin costo de apertura", budget: cop(900_000), impressions: 9_310, clicks: 405, status: "running" },
  { ...record("ad-3", "la-ceja", 2 * DAY), advertiser: "PetMarket", title: "Nutrición premium", budget: cop(250_000), impressions: 0, clicks: 0, status: "in_review" },
];

export const COSTS: CostLine[] = ([
  ["Operación de rescates", "rescue", 2_400_000],
  ["Infraestructura y mapas", "infrastructure", 780_000],
  ["Inferencia de Rastro", "ai", 540_000],
  ["Collares Live y SIM", "hardware", 1_150_000],
  ["Equipo de turno", "people", 6_800_000],
] as const).map(([concept, category, monthly], index) => ({ ...record(`cost-${index}`, "la-ceja", 30 * DAY), concept, category, monthly: cop(monthly) }));

export const SECURITY_EVENTS: SecurityEvent[] = [
  { ...record("sec-1", "global", 3 * HOUR), title: "Ráfaga de escaneos QR desde una sola IP", severity: "P1", origin: "Reglas de borde (demo)", status: "open" },
  { ...record("sec-2", "global", 30 * HOUR), title: "Varios intentos de inicio de sesión fallidos", severity: "P2", origin: "Auth (demo)", status: "open" },
  { ...record("sec-3", "global", 9 * DAY), title: "Dependencia con aviso de seguridad", severity: "P3", origin: "Revisión de dependencias (demo)", status: "contained", resolvedAt: ago(8 * DAY) },
];

export const LEGAL_RECORDS: LegalRecord[] = [
  { ...record("legal-1", "global", 60 * DAY), title: "Política de tratamiento de datos (Ley 1581)", kind: "policy", owner: "Founder", status: "ok", dueAt: ahead(120 * DAY) },
  { ...record("legal-2", "la-ceja", 2 * DAY), title: "Solicitud de eliminación de datos", kind: "data_request", owner: "Sofía Henao", status: "pending", dueAt: ahead(8 * DAY) },
  { ...record("legal-3", "global", 20 * DAY), title: "Respaldo y restauración de datos", kind: "system", owner: "Nicolás Roa", status: "pending", dueAt: ahead(3 * DAY) },
];

export const RASTRO_STATS: RastroDailyStat[] = Array.from({ length: 180 }, (_, day) =>
  ["la-ceja", "rionegro", "el-retiro", "medellin", "bogota"].map((territoryId, index) => {
    const conversations = 6 + ((day * 7 + index * 5) % 11);
    const escalated = (day + index * 2) % 4 === 0 ? 2 : (day + index) % 3 === 0 ? 1 : 0;
    const unresolved = day > 90 ? 2 : (day + index) % 2;
    return {
      ...record(`rastro-${territoryId}-${day}`, territoryId, day * DAY + HOUR),
      conversations,
      escalated,
      contained: conversations - escalated - unresolved,
    };
  }),
).flat();
