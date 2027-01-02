/** Cálculo de KPIs, salud de datos y filtros globales. Funciones puras. */
import { MRR_TREND } from "@/data/adminSeed";
import type {
  B2BAccount, DataHealthIssue, Kpi, ModerationItem, OpsCase, PeriodId, RastroDailyStat, SecurityEvent,
  SupportTicket, TerritoryScope,
} from "@/types/admin";

const DAY = 86_400_000;

export const PERIOD_DAYS: Record<PeriodId, number> = { today: 1, "7d": 7, "30d": 30, quarter: 90 };

const SCOPE_TERRITORIES: Record<Exclude<TerritoryScope, "global">, string[]> = {
  "la-ceja": ["la-ceja"],
  oriente: ["la-ceja", "rionegro", "el-retiro"],
  medellin: ["medellin"],
};

/** Los registros sin territorio propio (`global`) se ven con cualquier filtro. */
export const inScope = (scope: TerritoryScope, territoryId: string) =>
  scope === "global" || territoryId === "global" || SCOPE_TERRITORIES[scope].includes(territoryId);

export const formatCOP = (amount: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(amount);

export const periodStart = (period: PeriodId) => Date.now() - PERIOD_DAYS[period] * DAY;

const time = (iso: string) => new Date(iso).getTime();
const between = (iso: string | undefined, from: number, to: number) => !!iso && time(iso) > from && time(iso) <= to;
const openAt = (createdAt: string, endedAt: string | undefined, at: number) => time(createdAt) <= at && (!endedAt || time(endedAt) > at);
const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const isException = (item: OpsCase) =>
  item.status === "open" && (item.approval === "pending" || !item.assigneeId || time(item.slaDueAt) < Date.now() || !!item.duplicateOf);

const samples = (from: number, to: number, points: number) =>
  Array.from({ length: points }, (_, index) => from + ((to - from) * (index + 1)) / points);

function compare(current: number, previous: number, higherIsBetter: boolean, format: (value: number) => string) {
  const diff = current - previous;
  const direction = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
  return {
    comparison: diff === 0 ? "Sin cambio vs periodo anterior" : `${diff > 0 ? "+" : "−"}${format(Math.abs(diff))} vs periodo anterior`,
    direction: direction as Kpi["direction"],
    good: diff === 0 || diff > 0 === higherIsBetter,
  };
}

export interface KpiInput {
  period: PeriodId;
  territory: TerritoryScope;
  cases: OpsCase[];
  tickets: SupportTicket[];
  moderation: ModerationItem[];
  security: SecurityEvent[];
  accounts: B2BAccount[];
  rastro: RastroDailyStat[];
}

export function buildKpis({ period, territory, ...data }: KpiInput): Kpi[] {
  const now = Date.now();
  const days = PERIOD_DAYS[period];
  const start = now - days * DAY;
  const previousStart = start - days * DAY;
  const scoped = <T extends { territoryId: string }>(items: T[]) => items.filter((item) => inScope(territory, item.territoryId));
  const cases = scoped(data.cases);
  const points = samples(now - Math.max(days, 7) * DAY, now, 12);

  const open = cases.filter((item) => item.status === "open");
  const activeAt = (at: number) => cases.filter((item) => openAt(item.createdAt, item.closedAt, at)).length;
  const resolutionHours = average(
    cases.filter((item) => between(item.closedAt, start, now)).map((item) => (time(item.closedAt!) - time(item.createdAt)) / 3_600_000),
  );

  const closedIn = (from: number, to: number) => cases.filter((item) => between(item.closedAt, from, to));
  const reunitedIn = (from: number, to: number) => closedIn(from, to).filter((item) => item.outcome === "reunited");
  const reunited = reunitedIn(start, now);

  const stats = scoped(data.rastro);
  const containment = (from: number, to: number) => {
    const rows = stats.filter((row) => between(row.createdAt, from, to));
    return percent(rows.reduce((sum, row) => sum + row.contained, 0), rows.reduce((sum, row) => sum + row.conversations, 0));
  };
  const escalations = scoped(data.tickets).filter((ticket) => ticket.status === "open").length;

  const priority = [
    ...scoped(data.tickets).filter((item) => item.queue === "fraud" && item.severity === "P1").map((item) => [item.createdAt, item.resolvedAt] as const),
    ...scoped(data.moderation).filter((item) => item.severity === "P1").map((item) => [item.createdAt, item.resolvedAt] as const),
    ...scoped(data.security).filter((item) => item.severity === "P1").map((item) => [item.createdAt, item.resolvedAt] as const),
  ];
  const priorityAt = (at: number) => priority.filter(([from, to]) => openAt(from, to, at)).length;

  const costBetween = (from: number, to: number) => average(reunitedIn(from, to).map((item) => item.estimatedCost.amount));

  const accounts = scoped(data.accounts).filter((item) => item.status !== "trial");
  const mrr = accounts.reduce((sum, item) => sum + (item.status === "active" ? item.mrr.amount : 0), 0);
  const overdue = accounts.reduce((sum, item) => sum + item.overdue.amount, 0);
  const mrrSeries = MRR_TREND.map((factor) => Math.round(mrr * factor));

  const span = (now - points[0]!) / (points.length - 1);

  return [
    {
      id: "active",
      label: "Casos activos",
      value: String(open.length),
      secondary: `${open.filter(isException).length} en excepción · SLA prom. ${resolutionHours.toFixed(0)} h`,
      ...compare(activeAt(now), activeAt(start), false, String),
      series: points.map(activeAt),
      formula: "Casos abiertos ahora. SLA promedio = horas entre apertura y cierre de los casos cerrados en el periodo.",
      source: "Alertas, rescates PawFinds Live y casos demo.",
      drills: [{ view: "cases", filter: "exceptions" }],
    },
    {
      id: "rescues",
      label: "Rescates completados / en curso",
      value: `${reunited.length} / ${open.length}`,
      secondary: `Reencuentro ${percent(reunited.length, closedIn(start, now).filter((item) => item.outcome).length)} %`,
      ...compare(reunited.length, reunitedIn(previousStart, start).length, true, String),
      series: points.map((at) => reunitedIn(at - span, at).length),
      formula: "Completados = cierres con resultado «reencuentro» en el periodo. Tasa = reencuentros ÷ cierres con resultado.",
      source: "Casos unificados.",
      drills: [{ view: "cases", filter: "reunited" }],
    },
    {
      id: "rastro",
      label: "Escalaciones de Rastro",
      value: String(escalations),
      secondary: `Contención verificada ${containment(start, now)} %`,
      ...compare(containment(start, now), containment(previousStart, start), true, (value) => `${value} pts`),
      series: points.map((at) => containment(at - Math.max(span, DAY * 2), at)),
      formula: "Escalaciones abiertas. Contención = conversaciones resueltas sin humano ÷ conversaciones totales.",
      source: "Mesa de Apoyo y serie diaria demo de Rastro.",
      drills: [{ view: "support", filter: "escalations" }, { view: "rastro" }],
    },
    {
      id: "p1",
      label: "Alertas P1 de seguridad y T&S",
      value: String(priorityAt(now)),
      secondary: "Fraude, moderación y SOC",
      ...compare(priorityAt(now), priorityAt(start), false, String),
      series: points.map(priorityAt),
      formula: "Tickets P1 de fraude + reportes P1 + eventos P1 de seguridad sin resolver.",
      source: "Mesa de Apoyo, comunidad y eventos SOC demo.",
      drills: [{ view: "moderation", filter: "p1" }, { view: "secops" }],
    },
    {
      id: "cost",
      label: "Coste medio por rescate",
      value: formatCOP(Math.round(costBetween(start, now))),
      secondary: `${reunited.length} rescates completados`,
      ...compare(Math.round(costBetween(start, now)), Math.round(costBetween(previousStart, start)), false, formatCOP),
      series: points.map((at) => Math.round(costBetween(at - Math.max(span * 2, DAY * 3), at))),
      formula: "Suma del coste estimado de los rescates completados ÷ número de rescates completados.",
      source: "Coste estimado por caso (modelo demo).",
      drills: [{ view: "economy" }, { view: "cases", filter: "reunited" }],
    },
    {
      id: "mrr",
      label: "MRR neto / mora",
      value: formatCOP(mrr),
      secondary: `En mora ${formatCOP(overdue)}`,
      ...compare(mrr, mrrSeries[mrrSeries.length - 2]!, true, formatCOP),
      series: mrrSeries,
      formula: "MRR neto = cuotas mensuales de cuentas al día (sin pruebas). Mora = saldo vencido. Compara contra el mes anterior.",
      source: "Cuentas B2B demo.",
      drills: [{ view: "b2b", filter: "overdue" }, { view: "economy" }],
    },
  ];
}

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** Marca como duplicado el caso abierto más reciente con mismo nombre, especie y territorio. */
export function markDuplicates(cases: OpsCase[]) {
  const first = new Map<string, string>();
  [...cases]
    .filter((item) => item.status === "open")
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .forEach((item) => {
      const key = `${normalize(item.petName)}|${item.species}|${item.territoryId}`;
      const original = first.get(key);
      if (original) item.duplicateOf = original;
      else first.set(key, item.caseId);
    });
}

export function buildHealth(cases: OpsCase[]): DataHealthIssue[] {
  return cases.flatMap((item): DataHealthIssue[] => {
    const base = { caseId: item.caseId, title: `${item.caseId} · ${item.petName}` };
    const issues: DataHealthIssue[] = [];
    if (item.status === "open" && !item.assigneeId) issues.push({ ...base, id: `un-${item.caseId}`, kind: "unassigned", severity: "P2" });
    if (item.duplicateOf) issues.push({ ...base, id: `dup-${item.caseId}`, kind: "duplicate", severity: "P3" });
    if (item.status === "closed" && !item.outcome) issues.push({ ...base, id: `out-${item.caseId}`, kind: "no_outcome", severity: "P2" });
    return issues;
  });
}
