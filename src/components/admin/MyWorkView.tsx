import { useState } from "react";
import {
  ROLE_LABELS, acknowledgeHandover, addHandover, assignCase, setAvailability,
} from "@/services/adminService";
import type { Availability, OpsCase, Operator } from "@/types/admin";
import { useAdmin } from "./useAdmin";
import { Badge, Button, Card, Empty, Segmented, Select, SeverityBadge, cx, formatDate, formatDue, inputClass } from "./ui";

const AVAILABILITY: { value: Availability; label: string }[] = [
  { value: "available", label: "Disponible" },
  { value: "in_rescue", label: "En rescate" },
  { value: "paused", label: "En pausa" },
];

function Meter({ load, capacity }: { load: number; capacity: number }) {
  const over = load > capacity;
  return (
    <div className="min-w-40">
      <p className="text-xs font-semibold">
        {load} / {capacity} casos activos {over ? <span className="text-ops-p1">· Sobrecarga</span> : null}
      </p>
      <div role="meter" aria-label="Capacidad simultánea" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.min(load, capacity)} className="mt-1 h-1.5 overflow-hidden rounded-full bg-ops-raised">
        <div className={cx("h-full rounded-full", over ? "bg-ops-p1" : "bg-ops-solid")} style={{ width: `${Math.min(100, capacity ? (load / capacity) * 100 : 100)}%` }} />
      </div>
    </div>
  );
}

function CaseRow({ item }: { item: OpsCase }) {
  const { can, go } = useAdmin();
  return (
    <li>
      <button
        type="button"
        disabled={!can("cases")}
        onClick={() => go("cases", { case: item.caseId })}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-ops-raised disabled:pointer-events-none"
      >
        <SeverityBadge severity={item.severity} />
        <span className="font-semibold">{item.caseId}</span>
        <span className="min-w-0 flex-1 truncate">{item.title}</span>
        <span className="shrink-0 text-ops-muted">SLA {formatDue(item.slaDueAt)}</span>
      </button>
    </li>
  );
}

function TeamLoad({ openCases }: { openCases: OpsCase[] }) {
  const { snapshot, run } = useAdmin();
  const loadOf = (id: string) => openCases.filter((item) => item.assigneeId === id).length;
  const leastLoaded = (excludeId: string): Operator | undefined =>
    snapshot.operators
      .filter((item) => item.role === "RESCUE_OPS" && item.id !== excludeId && item.availability !== "paused")
      .sort((left, right) => loadOf(left.id) - loadOf(right.id))[0];
  const reassign = (caseId: string, operatorId: string) => run(() => assignCase(caseId, operatorId), `${caseId} reasignado.`);

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {snapshot.operators.map((operator) => {
        const assigned = openCases.filter((item) => item.assigneeId === operator.id);
        const target = leastLoaded(operator.id);
        return (
          <Card
            key={operator.id}
            title={`${operator.name} · ${ROLE_LABELS[operator.role]}`}
            actions={<Badge>{AVAILABILITY.find((item) => item.value === operator.availability)?.label}</Badge>}
          >
            <Meter load={assigned.length} capacity={operator.capacity} />
            <ul className="mt-3 space-y-2">
              {assigned.map((item) => (
                <li key={item.caseId} className="flex flex-wrap items-center gap-2 text-xs">
                  <SeverityBadge severity={item.severity} />
                  <span className="min-w-0 flex-1 truncate">{item.caseId} · {item.petName}</span>
                  <Button disabled={!target} onClick={() => target && reassign(item.caseId, target.id)}>
                    {target ? `Pasar a ${target.name.split(" ")[0]}` : "Sin relevo"}
                  </Button>
                  <Select
                    label={`Reasignar ${item.caseId}`}
                    value=""
                    placeholder="Otro…"
                    options={snapshot.operators.filter((other) => other.id !== operator.id).map((other) => ({ value: other.id, label: other.name }))}
                    onChange={(id) => reassign(item.caseId, id)}
                    className="w-28"
                  />
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

export function MyWorkView() {
  const { snapshot, session, operator, can, go, run } = useAdmin();
  const [tab, setTab] = useState<"mine" | "team">("mine");
  const [toId, setToId] = useState("");
  const [note, setNote] = useState("");

  const isSuper = session.activeRole === "SUPER_ADMIN";
  const openCases = snapshot.cases.filter((item) => item.status === "open");
  const mine = openCases.filter((item) => item.assigneeId === operator.id).sort((left, right) => left.slaDueAt.localeCompare(right.slaDueAt));
  const escalations = snapshot.tickets.filter((item) => item.status === "open" && (!item.assigneeId || item.assigneeId === operator.id));
  const deadlines = [
    ...mine.map((item) => ({ id: item.caseId, label: item.title, due: item.slaDueAt })),
    ...escalations.map((item) => ({ id: item.code, label: item.subject, due: item.slaDueAt })),
  ].sort((left, right) => left.due.localeCompare(right.due)).slice(0, 6);
  const handovers = snapshot.handovers.filter((item) => item.toId === operator.id || item.fromId === operator.id);
  const nameOf = (id: string) => snapshot.operators.find((item) => item.id === id)?.name ?? id;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <div className="mr-auto">
            <h1 className="text-lg font-bold">{operator.name}</h1>
            <p className="text-xs text-ops-muted">{ROLE_LABELS[operator.role]} · {operator.timezone}</p>
          </div>
          <Meter load={mine.length} capacity={operator.capacity} />
          <Segmented
            label="Disponibilidad"
            value={operator.availability}
            options={AVAILABILITY}
            onChange={(value) => run(() => setAvailability(operator.id, value), "Disponibilidad actualizada.")}
          />
        </div>
      </Card>
      {isSuper ? (
        <Segmented label="Sección" value={tab} options={[{ value: "mine", label: "Mi día" }, { value: "team", label: "Carga del Equipo" }]} onChange={setTab} />
      ) : null}
      {isSuper && tab === "team" ? <TeamLoad openCases={openCases} /> : (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card title={`Mis casos (${mine.length})`}>
            {mine.length ? <ul className="space-y-1">{mine.map((item) => <CaseRow key={item.caseId} item={item} />)}</ul> : <Empty>No tienes casos asignados.</Empty>}
          </Card>
          <Card title={`Escalaciones de Rastro (${escalations.length})`}>
            {escalations.length ? (
              <ul className="space-y-1">
                {escalations.map((item) => (
                  <li key={item.code}>
                    <button type="button" disabled={!can("support")} onClick={() => go("support", { item: item.code })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-ops-raised disabled:pointer-events-none">
                      <SeverityBadge severity={item.severity} />
                      <span className="font-semibold">{item.code}</span>
                      <span className="min-w-0 flex-1 truncate">{item.subject}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>Sin escalaciones pendientes.</Empty>}
          </Card>
          <Card title="Próximos vencimientos SLA">
            {deadlines.length ? (
              <ul className="space-y-2">
                {deadlines.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 text-xs">
                    <span className="font-semibold">{item.id}</span>
                    <span className="min-w-0 flex-1 truncate text-ops-muted">{item.label}</span>
                    <span className={cx("shrink-0 font-semibold", new Date(item.due).getTime() < Date.now() && "text-ops-p1")}>{formatDue(item.due)}</span>
                  </li>
                ))}
              </ul>
            ) : <Empty>Nada por vencer.</Empty>}
          </Card>
          <Card title="Entregas de turno">
            <div className="space-y-2">
              <Select
                label="Entregar turno a"
                value={toId}
                placeholder="Entregar turno a…"
                options={snapshot.operators.filter((item) => item.id !== operator.id).map((item) => ({ value: item.id, label: item.name }))}
                onChange={setToId}
              />
              <textarea rows={2} value={note} aria-label="Nota de relevo" placeholder="Qué queda pendiente…" onChange={(event) => setNote(event.target.value)} className={cx(inputClass, "resize-none")} />
              <Button
                variant="primary"
                disabled={!toId || !note.trim()}
                onClick={async () => { if (await run(() => addHandover(toId, note), "Entrega de turno guardada.")) setNote(""); }}
              >
                Dejar nota
              </Button>
            </div>
            <ul className="mt-3 space-y-2">
              {handovers.map((item) => (
                <li key={item.id} className="rounded-lg border border-ops-line p-2.5 text-xs">
                  <p className="text-ops-muted">{nameOf(item.fromId)} → {nameOf(item.toId)} · {formatDate(item.createdAt)}</p>
                  <p className="my-1">{item.note}</p>
                  {item.acknowledgedAt ? <Badge tone="border-ops-ok/40 text-ops-ok">Recibida</Badge>
                    : item.toId === operator.id ? <Button onClick={() => run(() => acknowledgeHandover(item.id), "Relevo confirmado.")}>Marcar como recibida</Button>
                    : <Badge>Sin confirmar</Badge>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
