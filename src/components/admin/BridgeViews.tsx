import type { ReactNode } from "react";
import { PERIOD_DAYS, ROLE_LABELS, formatCOP, inScope, periodStart } from "@/services/adminService";
import { useAdmin } from "./useAdmin";
import { Badge, Card, Empty, SeverityBadge, formatDate } from "./ui";

type Row = { id: string; cells: ReactNode[] };

function BridgeView({ title, metrics, tables }: {
  title: string;
  metrics: { label: string; value: string | number }[];
  tables: { title: string; headings: string[]; rows: Row[] }[];
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-bold">{title}</h1>
        <Badge>Datos demo</Badge>
        <Badge>Vista resumen · Sesión B</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-xl border border-ops-line bg-ops-card p-4">
            <p className="text-xs font-semibold text-ops-muted">{metric.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{metric.value}</p>
          </div>
        ))}
      </div>
      {tables.map((table) => (
        <Card key={table.title} title={table.title}>
          {table.rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-ops-muted">
                  <tr>{table.headings.map((heading) => <th key={heading} className="px-2 py-1.5 font-semibold">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.id} className="border-t border-ops-line">
                      {row.cells.map((cell, index) => <td key={index} className="px-2 py-2 tabular-nums">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin registros en este territorio o periodo.</Empty>}
        </Card>
      ))}
    </div>
  );
}

const total = <T,>(items: T[], value: (item: T) => number) => items.reduce((sum, item) => sum + value(item), 0);
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)} %` : "—");

function useScoped() {
  const { snapshot, prefs } = useAdmin();
  const scoped = <T extends { territoryId: string }>(items: T[]) => items.filter((item) => inScope(prefs.territory, item.territoryId));
  return { snapshot, prefs, scoped };
}

export function B2BView() {
  const { snapshot, scoped } = useScoped();
  const { search } = useAdmin();
  const accounts = scoped(snapshot.bridge.accounts).filter((item) => search.filter !== "overdue" || item.overdue.amount > 0);
  const campaigns = scoped(snapshot.bridge.campaigns);
  return (
    <BridgeView
      title="Aliados B2B y Ads"
      metrics={[
        { label: "MRR", value: formatCOP(total(accounts.filter((item) => item.status !== "trial"), (item) => item.mrr.amount)) },
        { label: "Cartera en mora", value: formatCOP(total(accounts, (item) => item.overdue.amount)) },
        { label: "Solicitudes de alianza", value: snapshot.bridge.applications },
        { label: "CTR de campañas", value: percent(total(campaigns, (item) => item.clicks), total(campaigns, (item) => item.impressions)) },
      ]}
      tables={[
        {
          title: search.filter === "overdue" ? "Cuentas en mora" : "Cuentas",
          headings: ["Aliado", "Plan", "MRR", "Mora", "Estado"],
          rows: accounts.map((item) => ({ id: item.id, cells: [item.name, item.plan, formatCOP(item.mrr.amount), formatCOP(item.overdue.amount), { active: "Activa", overdue: "En mora", trial: "Prueba" }[item.status]] })),
        },
        {
          title: "Campañas",
          headings: ["Anunciante", "Campaña", "Presupuesto", "Impresiones", "Clics", "Estado"],
          rows: campaigns.map((item) => ({ id: item.id, cells: [item.advertiser, item.title, formatCOP(item.budget.amount), item.impressions.toLocaleString("es-CO"), item.clicks.toLocaleString("es-CO"), { running: "Activa", paused: "Pausada", in_review: "En revisión" }[item.status]] })),
        },
      ]}
    />
  );
}

export function EconomyView() {
  const { snapshot, scoped } = useScoped();
  const costs = scoped(snapshot.bridge.costs);
  const devices = scoped(snapshot.bridge.devices);
  const monthly = total(costs, (item) => item.monthly.amount);
  return (
    <BridgeView
      title="Economía y Flota"
      metrics={[
        { label: "Coste operativo mensual", value: formatCOP(monthly) },
        { label: "Coste de IA mensual", value: formatCOP(total(costs.filter((item) => item.category === "ai"), (item) => item.monthly.amount)) },
        { label: "Dispositivos en línea", value: `${devices.filter((item) => item.status === "online").length} / ${devices.length}` },
        { label: "Batería baja (< 20 %)", value: devices.filter((item) => item.batteryPct < 20).length },
      ]}
      tables={[
        { title: "Líneas de coste", headings: ["Concepto", "Mensual", "Peso"], rows: costs.map((item) => ({ id: item.id, cells: [item.concept, formatCOP(item.monthly.amount), percent(item.monthly.amount, monthly)] })) },
        { title: "Flota QR / GPS", headings: ["Serial", "Mascota", "Estado", "Batería"], rows: devices.map((item) => ({ id: item.id, cells: [item.serial, item.petName, { online: "En línea", offline: "Sin señal", unlinked: "Sin vincular" }[item.status], `${item.batteryPct} %`] })) },
      ]}
    />
  );
}

export function UsersView() {
  const { snapshot, scoped } = useScoped();
  const users = scoped(snapshot.bridge.users);
  const territories = scoped(snapshot.bridge.territories);
  return (
    <BridgeView
      title="Usuarios y Territorios"
      metrics={[
        { label: "Usuarios", value: users.length },
        { label: "Verificados", value: percent(users.filter((item) => item.verified).length, users.length) },
        { label: "Territorios activos", value: territories.length },
        { label: "Aliados en territorio", value: total(territories, (item) => item.allies) },
      ]}
      tables={[
        { title: "Usuarios (contacto enmascarado)", headings: ["Nombre", "Correo", "Teléfono", "Trust Tier", "Verificado"], rows: users.map((item) => ({ id: item.id, cells: [item.displayName, item.contact.email, item.contact.phone, item.trustTier, item.verified ? "Sí" : "No"] })) },
        { title: "Territorios", headings: ["Territorio", "Zona horaria", "Moneda", "Casos abiertos", "Aliados"], rows: territories.map((item) => ({ id: item.id, cells: [item.name, item.timezone, item.currency, item.openCases, item.allies] })) },
      ]}
    />
  );
}

export function RastroView() {
  const { snapshot, prefs, scoped } = useScoped();
  const since = periodStart(prefs.period);
  const stats = scoped(snapshot.bridge.rastro).filter((item) => new Date(item.createdAt).getTime() >= new Date(since).getTime());
  const conversations = total(stats, (item) => item.conversations);
  return (
    <BridgeView
      title="Rastro AI Studio"
      metrics={[
        { label: `Conversaciones (${PERIOD_DAYS[prefs.period]} d)`, value: conversations.toLocaleString("es-CO") },
        { label: "Contención verificada", value: percent(total(stats, (item) => item.contained), conversations) },
        { label: "Escalaciones a humano", value: total(stats, (item) => item.escalated) },
        { label: "Propuestas por revisar", value: snapshot.proposals.length },
      ]}
      tables={[
        { title: "Propuestas para la Knowledge Base", headings: ["Título", "Ticket", "Autor", "Fecha"], rows: snapshot.proposals.map((item) => ({ id: item.id, cells: [item.title, item.ticketId, item.authorName, formatDate(item.createdAt)] })) },
      ]}
    />
  );
}

export function SecOpsView() {
  const { snapshot, scoped } = useScoped();
  const events = scoped(snapshot.bridge.security);
  const open = events.filter((item) => item.status === "open");
  return (
    <BridgeView
      title="Ciberseguridad SOC"
      metrics={[
        { label: "Eventos abiertos", value: open.length },
        { label: "P1 abiertos", value: open.filter((item) => item.severity === "P1").length },
        { label: "Contenidos", value: events.length - open.length },
        { label: "Acciones auditadas", value: snapshot.audit.length },
      ]}
      tables={[
        { title: "Eventos de seguridad", headings: ["Severidad", "Evento", "Origen", "Estado", "Detectado"], rows: events.map((item) => ({ id: item.id, cells: [<SeverityBadge severity={item.status === "contained" ? "OK" : item.severity} />, item.title, item.origin, item.status === "open" ? "Abierto" : "Contenido", formatDate(item.createdAt)] })) },
      ]}
    />
  );
}

export function SystemView() {
  const { snapshot, scoped } = useScoped();
  const records = scoped(snapshot.bridge.legal);
  return (
    <BridgeView
      title="Legal, Equipo y Sistema"
      metrics={[
        { label: "Pendientes", value: records.filter((item) => item.status === "pending").length },
        { label: "Solicitudes de datos", value: records.filter((item) => item.kind === "data_request").length },
        { label: "Equipo", value: snapshot.operators.length },
        { label: "Módulos con alerta", value: snapshot.modules.filter((item) => item.severity !== "OK").length },
      ]}
      tables={[
        { title: "Cumplimiento y sistema", headings: ["Registro", "Tipo", "Responsable", "Estado", "Fecha límite"], rows: records.map((item) => ({ id: item.id, cells: [item.title, { policy: "Política", data_request: "Solicitud de datos", system: "Sistema" }[item.kind], item.owner, item.status === "ok" ? "Al día" : "Pendiente", formatDate(item.dueAt)] })) },
        { title: "Equipo", headings: ["Nombre", "Rol", "Correo", "Zona horaria"], rows: snapshot.operators.map((item) => ({ id: item.id, cells: [item.name, ROLE_LABELS[item.role], item.email, item.timezone] })) },
      ]}
    />
  );
}
