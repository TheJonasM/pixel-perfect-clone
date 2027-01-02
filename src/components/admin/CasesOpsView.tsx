import { Check, Megaphone } from "lucide-react";
import { useState } from "react";
import {
  approveCases, isException, periodStart, rejectCases, sendBroadcast, setApprovalRules,
} from "@/services/adminService";
import type { OpsCase, TerritoryScope } from "@/types/admin";
import { APPROVAL_LABELS, CaseDrawer } from "./CaseDrawer";
import { useAdmin } from "./useAdmin";
import { Badge, Button, Card, Empty, Modal, ReasonModal, Segmented, Select, SeverityBadge, Switch, cx, formatDate, formatDue, inputClass } from "./ui";

const QUICK: { value: string; label: string; test: (item: OpsCase) => boolean }[] = [
  { value: "all", label: "Todos", test: () => true },
  { value: "exceptions", label: "Cola por Excepción", test: (item) => item.status === "open" && isException(item) },
  { value: "live", label: "Rescates PawFinds Live", test: (item) => item.source === "live_rescue" },
  { value: "unassigned", label: "Sin responsable", test: (item) => item.status === "open" && !item.assigneeId },
  { value: "reopened", label: "Reabiertos", test: (item) => item.reopenedCount > 0 },
  { value: "reunited", label: "Reencuentros", test: (item) => item.outcome === "reunited" },
  { value: "duplicates", label: "Duplicados", test: (item) => !!item.duplicateOf },
  { value: "no_outcome", label: "Sin resultado", test: (item) => item.status === "closed" && !item.outcome },
];

const Box = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) => (
  <button
    type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cx("grid h-4 w-4 place-items-center rounded border", checked ? "border-transparent bg-ops-solid text-ops-on-solid" : "border-ops-muted")}
  >
    {checked ? <Check className="h-3 w-3" /> : null}
  </button>
);

function Rules() {
  const { snapshot, run } = useAdmin();
  const rules = snapshot.approvalRules;
  const save = (changes: Partial<typeof rules>) => run(() => setApprovalRules({ ...rules, ...changes }), "Reglas actualizadas.");
  return (
    <Card title="Motor de Confianza y Auto-Aprobación · Zero-Touch Ops">
      <div className="grid gap-4 md:grid-cols-2">
        <Switch label="Auto-aprobar Nivel 3 Verificados" checked={rules.autoApproveVerifiedLevel3} onChange={(value) => save({ autoApproveVerifiedLevel3: value })} />
        <Switch label="Exigir teléfono verificado en alertas urgentes" checked={rules.requireVerifiedPhoneForUrgent} onChange={(value) => save({ requireVerifiedPhoneForUrgent: value })} />
        <Switch label="Reasignación automática si vence SLA" checked={rules.autoReassignOnSlaBreach} onChange={(value) => save({ autoReassignOnSlaBreach: value })} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-auto">Score máximo de riesgo para auto-aprobar</span>
          <Button aria-label="Bajar score máximo" disabled={rules.maxRiskScore <= 0} onClick={() => save({ maxRiskScore: rules.maxRiskScore - 5 })}>−</Button>
          <strong className="w-8 text-center">{rules.maxRiskScore}</strong>
          <Button aria-label="Subir score máximo" disabled={rules.maxRiskScore >= 100} onClick={() => save({ maxRiskScore: rules.maxRiskScore + 5 })}>+</Button>
        </div>
      </div>
    </Card>
  );
}

const ZONES: { value: TerritoryScope; label: string }[] = [
  { value: "la-ceja", label: "La Ceja" },
  { value: "oriente", label: "Oriente Antioqueño" },
  { value: "medellin", label: "Medellín" },
  { value: "global", label: "Todos los territorios" },
];

function BroadcastModal({ onClose }: { onClose: () => void }) {
  const { run } = useAdmin();
  const [scope, setScope] = useState<TerritoryScope | "">("");
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const zone = ZONES.find((item) => item.value === scope)?.label;
  return (
    <Modal title="Broadcast de Emergencia" onClose={onClose}>
      {confirming && scope ? (
        <>
          <p className="text-sm">Vas a emitir esta alerta a <strong>{zone}</strong>:</p>
          <p className="rounded-lg border border-ops-p1/40 bg-ops-p1/10 p-3 text-sm">{message}</p>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setConfirming(false)}>Editar</Button>
            <Button variant="danger" onClick={async () => { if (await run(() => sendBroadcast(scope, message), `Broadcast registrado para ${zone}.`)) onClose(); }}>
              Confirmar y emitir
            </Button>
          </div>
        </>
      ) : (
        <>
          <Select label="Ciudad o zona" value={scope} options={ZONES} placeholder="Ciudad o zona…" onChange={setScope} />
          <textarea rows={3} maxLength={240} value={message} aria-label="Mensaje de la alerta" placeholder="Mensaje breve y accionable" onChange={(event) => setMessage(event.target.value)} className={cx(inputClass, "resize-none")} />
          <p className="text-xs text-ops-muted">Prototipo: queda registrado en la consola; todavía no envía notificaciones al público.</p>
          <div className="flex justify-end gap-2">
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="primary" disabled={!scope || !message.trim()} onClick={() => setConfirming(true)}>Revisar</Button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function CasesOpsView() {
  const { snapshot, prefs, search, go, run } = useAdmin();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState(false);
  const [broadcast, setBroadcast] = useState(false);

  const quick = QUICK.find((item) => item.value === search.filter) ?? QUICK[0]!;
  const since = periodStart(prefs.period);
  const inPeriod = snapshot.cases.filter((item) => item.status === "open" || (item.closedAt ?? item.updatedAt) >= new Date(since).toISOString());
  const term = query.trim().toLowerCase();
  const rows = inPeriod
    .filter(quick.test)
    .filter((item) => !term || `${item.caseId} ${item.title} ${item.reporterName}`.toLowerCase().includes(term));
  const chosen = selected.filter((id) => rows.some((item) => item.caseId === id));
  const open = snapshot.cases.find((item) => item.caseId === search.case);
  const keep = search.filter ? { filter: search.filter } : {};
  const nameOf = (id: string | null) => snapshot.operators.find((item) => item.id === id)?.name ?? "Sin responsable";

  const toggle = (ids: string[], on: boolean) => setSelected(on ? [...new Set([...selected, ...ids])] : selected.filter((id) => !ids.includes(id)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold">Casos y Rescates</h1>
        <Button variant="danger" onClick={() => setBroadcast(true)}><Megaphone className="h-3.5 w-3.5" /> Broadcast de Emergencia</Button>
      </div>
      <Rules />
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Vista rápida" value={quick.value} options={QUICK} onChange={(filter) => go("cases", { filter })} />
        <input value={query} aria-label="Buscar casos" placeholder="Buscar CASE, mascota o reportante" onChange={(event) => setQuery(event.target.value)} className={cx(inputClass, "ml-auto max-w-72 py-1.5 text-xs")} />
      </div>
      {chosen.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-ops-accent/40 bg-ops-raised px-3 py-2 text-xs">
          <strong className="mr-auto">{chosen.length} seleccionados</strong>
          <Button variant="primary" onClick={async () => { if (await run(() => approveCases(chosen), "Aprobación en lote aplicada.")) setSelected([]); }}>Aprobar</Button>
          <Button variant="danger" onClick={() => setRejecting(true)}>Rechazar</Button>
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-ops-line bg-ops-card">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead className="border-b border-ops-line text-[10px] uppercase tracking-wider text-ops-muted">
            <tr>
              <th className="w-8 px-3 py-2">
                <Box label="Seleccionar todos" checked={!!rows.length && chosen.length === rows.length} onChange={(on) => toggle(rows.map((item) => item.caseId), on)} />
              </th>
              {["Caso", "Severidad", "Mascota y zona", "Estado", "Riesgo", "Responsable", "SLA", "Creado"].map((heading) => <th key={heading} className="px-2 py-2 font-semibold">{heading}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.caseId} className="border-b border-ops-line last:border-0 hover:bg-ops-raised">
                <td className="px-3 py-2"><Box label={`Seleccionar ${item.caseId}`} checked={selected.includes(item.caseId)} onChange={(on) => toggle([item.caseId], on)} /></td>
                <td className="px-2 py-2">
                  <button type="button" onClick={() => go("cases", { ...keep, case: item.caseId })} className="font-bold text-ops-accent hover:underline">{item.caseId}</button>
                </td>
                <td className="px-2 py-2"><SeverityBadge severity={item.severity} /></td>
                <td className="max-w-64 truncate px-2 py-2">{item.title}</td>
                <td className="px-2 py-2"><Badge>{item.status === "closed" ? "Cerrado" : APPROVAL_LABELS[item.approval]}</Badge></td>
                <td className="px-2 py-2 tabular-nums">{item.riskScore}</td>
                <td className="px-2 py-2">{nameOf(item.assigneeId)}</td>
                <td className={cx("whitespace-nowrap px-2 py-2", item.status === "open" && new Date(item.slaDueAt).getTime() < Date.now() && "font-semibold text-ops-p1")}>
                  {item.status === "open" ? formatDue(item.slaDueAt) : "—"}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-ops-muted">{formatDate(item.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length ? null : <Empty>No hay casos para estos filtros.</Empty>}
      </div>

      {open ? <CaseDrawer key={open.caseId} item={open} onClose={() => go("cases", keep)} /> : null}
      {broadcast ? <BroadcastModal onClose={() => setBroadcast(false)} /> : null}
      {rejecting ? (
        <ReasonModal
          title={`Rechazar ${chosen.length} casos`}
          label="Motivo del rechazo"
          confirm="Rechazar"
          onClose={() => setRejecting(false)}
          onConfirm={async (reason) => {
            const done = await run(() => rejectCases(chosen, reason), "Rechazo en lote aplicado.");
            if (done) setSelected([]);
            return done;
          }}
        />
      ) : null}
    </div>
  );
}
