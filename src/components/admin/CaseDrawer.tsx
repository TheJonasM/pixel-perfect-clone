import { useState } from "react";
import {
  OUTCOME_LABELS, approveCases, assignCase, closeCase, formatCOP, rejectCases, reopenCase, revealContact, setCasePartner,
  type PiiSubject,
} from "@/services/adminService";
import { ORGANIZATIONS } from "@/services/organizationsService";
import type { CaseOutcome, ContactMask, OpsCase } from "@/types/admin";
import { useAdmin } from "./useAdmin";
import { Badge, Button, Drawer, ReasonModal, Select, SeverityBadge, cx, formatDate, inputClass } from "./ui";

export const APPROVAL_LABELS: Record<OpsCase["approval"], string> = { pending: "Por aprobar", approved: "Aprobado", rejected: "Rechazado" };

/** Correo y teléfono ocultos hasta que se registra un motivo. */
export function PiiBlock({ subject, masked }: { subject: PiiSubject; masked: ContactMask }) {
  const [revealed, setRevealed] = useState<ContactMask | null>(null);
  const [asking, setAsking] = useState(false);
  const { run } = useAdmin();
  const shown = revealed ?? masked;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ops-line p-2.5 text-xs">
      <p>
        {shown.email}<br />{shown.phone}
      </p>
      {revealed ? <Badge>Consulta registrada</Badge> : <Button onClick={() => setAsking(true)}>Revelar con motivo</Button>}
      {asking ? (
        <ReasonModal
          title={`Datos personales · ${subject.id}`}
          label="Motivo de la consulta (queda en el Audit Log)"
          confirm="Revelar"
          onClose={() => setAsking(false)}
          onConfirm={(reason) => run(async () => setRevealed(await revealContact(subject, reason)), "Consulta registrada.")}
        />
      ) : null}
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-[10px] font-semibold uppercase tracking-wider text-ops-muted">{label}</dt>
    <dd className="mt-0.5 text-xs">{children}</dd>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ops-muted">{title}</h3>
    {children}
  </section>
);

const OUTCOMES = (Object.keys(OUTCOME_LABELS) as CaseOutcome[]).map((value) => ({ value, label: OUTCOME_LABELS[value] }));

function CloseForm({ item }: { item: OpsCase }) {
  const { run } = useAdmin();
  const [outcome, setOutcome] = useState<CaseOutcome | "">("");
  const [note, setNote] = useState("");
  return (
    <Section title={item.status === "open" ? "Cerrar caso" : "Registrar resultado"}>
      <Select label="Resultado" value={outcome} options={OUTCOMES} placeholder="Motivo de cierre…" onChange={setOutcome} />
      <textarea rows={2} value={note} aria-label="Nota de cierre" placeholder="Nota obligatoria" onChange={(event) => setNote(event.target.value)} className={cx(inputClass, "resize-none")} />
      <Button
        variant="primary"
        disabled={!outcome || !note.trim()}
        onClick={async () => { if (outcome && (await run(() => closeCase(item.caseId, outcome, note), `${item.caseId} cerrado.`))) setNote(""); }}
      >
        {item.status === "open" ? "Cerrar caso" : "Guardar resultado"}
      </Button>
    </Section>
  );
}

export function CaseDrawer({ item, onClose }: { item: OpsCase; onClose: () => void }) {
  const { snapshot, can, go, run } = useAdmin();
  const [reasonFor, setReasonFor] = useState<"reject" | "reopen" | null>(null);
  const ticket = snapshot.tickets.find((candidate) => candidate.code === item.ticketId);

  return (
    <Drawer title={`${item.caseId} · ${item.petName}`} onClose={onClose}>
      <div className="flex flex-wrap gap-1.5">
        <SeverityBadge severity={item.severity} />
        <Badge>{item.status === "open" ? "Abierto" : "Cerrado"}</Badge>
        <Badge>{APPROVAL_LABELS[item.approval]}{item.approvalMode === "auto" ? " · Zero-Touch" : ""}</Badge>
        {item.source === "live_rescue" ? <Badge tone="border-ops-accent/40 text-ops-accent">PawFinds Live</Badge> : null}
        {item.duplicateOf ? <Badge tone="border-ops-p3/40 text-ops-p3">Posible duplicado de {item.duplicateOf}</Badge> : null}
        {item.isDemo ? <Badge>Demo</Badge> : null}
      </div>

      {item.status === "open" && item.approval === "pending" ? (
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => run(() => approveCases([item.caseId]), `${item.caseId} aprobado.`)}>Aprobar</Button>
          <Button variant="danger" onClick={() => setReasonFor("reject")}>Rechazar</Button>
        </div>
      ) : null}

      <Section title="Reporte">
        {item.photo ? <img src={item.photo} alt={`Foto de ${item.petName}`} className="h-40 w-full rounded-lg object-cover" /> : null}
        <p className="text-sm">{item.description}</p>
        <dl className="grid grid-cols-2 gap-3">
          <Field label="Especie">{item.species}</Field>
          <Field label="Zona">{item.zone}</Field>
          <Field label="Riesgo">{item.riskScore} / 100</Field>
          <Field label="Confianza">Nivel {item.trustLevel} · {item.phoneVerified ? "teléfono verificado" : "sin verificar"}</Field>
          <Field label="Vence SLA">{formatDate(item.slaDueAt)}</Field>
          <Field label="Coste estimado">{formatCOP(item.estimatedCost.amount)}</Field>
          <Field label="Dispositivo QR / GPS">{item.device ?? "Sin dispositivo asociado"}</Field>
          <Field label="Resultado">{item.outcome ? OUTCOME_LABELS[item.outcome] : item.status === "closed" ? "Sin registrar" : "En curso"}</Field>
        </dl>
      </Section>

      <Section title={`Avistamientos (${item.sightings.length})`}>
        {item.sightings.length ? item.sightings.map((sighting) => (
          <p key={sighting.id} className="rounded-lg border border-ops-line p-2.5 text-xs">
            <strong>{sighting.place}</strong> · {formatDate(sighting.at)}<br />{sighting.note}
          </p>
        )) : <p className="text-xs text-ops-muted">Sin avistamientos.</p>}
      </Section>

      <Section title={`Propietario · ${item.reporterName}`}>
        <PiiBlock key={item.caseId} subject={{ type: "case", id: item.caseId }} masked={item.contact} />
        {ticket ? (
          <Button disabled={!can("support")} onClick={() => go("support", { item: ticket.code })}>Conversación con Rastro · {ticket.code}</Button>
        ) : <p className="text-xs text-ops-muted">Sin conversación con Rastro.</p>}
      </Section>

      <Section title="Responsables">
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Operador responsable"
            value={item.assigneeId ?? "none"}
            options={[{ value: "none", label: "Sin responsable" }, ...snapshot.operators.map((operator) => ({ value: operator.id, label: operator.name }))]}
            onChange={(id) => run(() => assignCase(item.caseId, id === "none" ? null : id), "Responsable actualizado.")}
          />
          <Select
            label="Aliado participante"
            value={item.partnerId ?? "none"}
            options={[{ value: "none", label: "Sin aliado" }, ...ORGANIZATIONS.map((organization) => ({ value: organization.id, label: organization.name }))]}
            onChange={(id) => run(() => setCasePartner(item.caseId, id === "none" ? null : id), "Aliado actualizado.")}
          />
        </div>
      </Section>

      <Section title="Cronología">
        <ol className="space-y-2 border-l border-ops-line pl-3">
          {item.events.map((event) => (
            <li key={event.id} className="text-xs">
              <p>{event.label}</p>
              <p className="text-ops-muted">{formatDate(event.at)} · {event.actor}</p>
            </li>
          ))}
        </ol>
      </Section>

      {item.status === "open" || !item.outcome ? <CloseForm key={item.caseId} item={item} /> : null}
      {item.status === "closed" ? <Button onClick={() => setReasonFor("reopen")}>Reabrir caso</Button> : null}

      {reasonFor ? (
        <ReasonModal
          title={`${reasonFor === "reject" ? "Rechazar" : "Reabrir"} ${item.caseId}`}
          label="Motivo"
          confirm={reasonFor === "reject" ? "Rechazar" : "Reabrir"}
          onClose={() => setReasonFor(null)}
          onConfirm={(reason) =>
            reasonFor === "reject"
              ? run(() => rejectCases([item.caseId], reason), `${item.caseId} rechazado.`)
              : run(() => reopenCase(item.caseId, reason), `${item.caseId} reabierto.`)
          }
        />
      ) : null}
    </Drawer>
  );
}
