import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import type { Kpi } from "@/types/admin";
import { useAdmin } from "./useAdmin";
import { Badge, Card, Empty, SeverityBadge, Sparkline, Tip, cx, formatDate } from "./ui";

function KpiTile({ kpi }: { kpi: Kpi }) {
  const { can, go } = useAdmin();
  const drill = kpi.drills.find((item) => can(item.view));
  const Arrow = kpi.direction === "up" ? ArrowUpRight : kpi.direction === "down" ? ArrowDownRight : ArrowRight;
  return (
    <div className="relative rounded-xl border border-ops-line bg-ops-card p-4 hover:border-ops-accent/60">
      <button
        type="button"
        disabled={!drill}
        aria-label={`Ver detalle de ${kpi.label}`}
        onClick={() => drill && go(drill.view, drill.filter ? { filter: drill.filter } : {})}
        className="absolute inset-0 rounded-xl"
      />
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-xs font-semibold text-ops-muted">{kpi.label}</h3>
        <span className="relative">
          <Tip text={<><strong>Fórmula:</strong> {kpi.formula}<br /><strong>Fuente:</strong> {kpi.source}</>} />
        </span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-2xl font-bold tabular-nums">{kpi.value}</p>
        <Sparkline values={kpi.series} label={kpi.label} />
      </div>
      <p className="mt-1 text-xs text-ops-muted">{kpi.secondary}</p>
      <p className={cx("mt-2 flex items-center gap-1 text-xs font-semibold", kpi.direction === "flat" ? "text-ops-muted" : kpi.good ? "text-ops-ok" : "text-ops-p1")}>
        <Arrow className="h-3.5 w-3.5" />
        {kpi.comparison}
      </p>
    </div>
  );
}

export function OverviewView() {
  const { snapshot, can, go } = useAdmin();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-bold">Centro de Mando</h1>
        <Badge>Datos demo</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {snapshot.kpis.map((kpi) => <KpiTile key={kpi.id} kpi={kpi} />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Salud de datos operativa">
          {snapshot.health.length ? (
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {snapshot.health.map((issue) => (
                <li key={issue.id}>
                  <button
                    type="button"
                    disabled={!can("cases")}
                    onClick={() => go("cases", { case: issue.caseId })}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-ops-raised disabled:pointer-events-none"
                  >
                    <SeverityBadge severity={issue.severity} />
                    <span className="min-w-0 flex-1">{issue.title}</span>
                    {can("cases") ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ops-muted" /> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty>Sin problemas de datos.</Empty>}
        </Card>
        <Card title="Audit Log en vivo">
          {snapshot.audit.length ? (
            <ul aria-live="polite" className="max-h-80 space-y-2 overflow-y-auto">
              {snapshot.audit.slice(0, 40).map((entry) => (
                <li key={entry.id} className="border-b border-ops-line pb-2 text-xs last:border-0">
                  <p><strong>{entry.actorName}</strong> · {entry.action} <span className="text-ops-accent">{entry.target}</span></p>
                  <p className="text-ops-muted">{formatDate(entry.createdAt)} · {entry.detail}</p>
                </li>
              ))}
            </ul>
          ) : <Empty>Todavía no hay acciones registradas.</Empty>}
        </Card>
        <Card title="Salud de módulos">
          <ul className="space-y-2">
            {snapshot.modules.map((module) => (
              <li key={module.id} className="flex items-start gap-2 text-xs">
                <SeverityBadge severity={module.severity} />
                <div>
                  <p className="font-semibold">{module.name}</p>
                  <p className="text-ops-muted">{module.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
