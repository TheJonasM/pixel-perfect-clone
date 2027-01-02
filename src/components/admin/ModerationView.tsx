import { useState } from "react";
import {
  SANCTION_ACTION_LABELS, SANCTION_REASON_LABELS, applySanction, sanctionHistory, setModerationRule,
} from "@/services/adminService";
import type { ContentKind, ModerationItem, SanctionAction, SanctionReason } from "@/types/admin";
import { useAdmin } from "./useAdmin";
import { Badge, Button, Card, Drawer, Empty, Segmented, Select, SeverityBadge, Switch, cx, formatDate, inputClass } from "./ui";

const KINDS: Record<ContentKind, string> = { post: "Publicación", short: "Short", profile: "Perfil", alert: "Alerta" };

const FILTERS: { value: string; label: string; test: (item: ModerationItem) => boolean }[] = [
  { value: "open", label: "Abiertos", test: (item) => item.status === "open" },
  { value: "p1", label: "P1", test: (item) => item.status === "open" && item.severity === "P1" },
  { value: "resolved", label: "Resueltos", test: (item) => item.status === "resolved" },
  { value: "all", label: "Todos", test: () => true },
];

const ACTIONS = Object.keys(SANCTION_ACTION_LABELS) as SanctionAction[];
const REASONS = (Object.keys(SANCTION_REASON_LABELS) as SanctionReason[]).map((value) => ({ value, label: SANCTION_REASON_LABELS[value] }));

function ReviewDrawer({ item, onClose }: { item: ModerationItem; onClose: () => void }) {
  const { snapshot, run } = useAdmin();
  const [action, setAction] = useState<SanctionAction | "">("");
  const [reason, setReason] = useState<SanctionReason | "">("");
  const [note, setNote] = useState("");
  const history = sanctionHistory(snapshot.sanctions, item.authorId);

  return (
    <Drawer title={`${KINDS[item.kind]} de ${item.authorName}`} onClose={onClose}>
      <div className="flex flex-wrap gap-1.5">
        <SeverityBadge severity={item.status === "resolved" ? "OK" : item.severity} />
        <Badge>{item.reportCount} {item.reportCount === 1 ? "reporte" : "reportes"}</Badge>
        <Badge>{item.hidden ? "Oculto al público" : "Visible"}</Badge>
        {item.source === "demo" ? <Badge>Demo</Badge> : null}
      </div>
      <figure className="rounded-lg border border-ops-line p-3">
        {item.mediaUrl ? <img src={item.mediaUrl} alt="Contenido reportado" className="mb-2 max-h-56 w-full rounded-md object-cover" /> : null}
        <blockquote className="text-sm">{item.excerpt}</blockquote>
        <figcaption className="mt-2 text-xs text-ops-muted">Motivos reportados: {item.reasons.join(", ")}</figcaption>
      </figure>
      <section className="space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ops-muted">Reincidencia ({history.length})</h3>
        {history.length ? history.map((entry) => (
          <p key={entry.id} className="rounded-lg border border-ops-line p-2.5 text-xs">
            <strong>{SANCTION_ACTION_LABELS[entry.action]}</strong> · {SANCTION_REASON_LABELS[entry.reason]}<br />
            <span className="text-ops-muted">{formatDate(entry.createdAt)} · {entry.actorName}{entry.note ? ` · ${entry.note}` : ""}</span>
          </p>
        )) : <p className="text-xs text-ops-muted">Sin antecedentes.</p>}
      </section>
      <section className="space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ops-muted">Decisión</h3>
        <div className="flex flex-wrap gap-1.5">
          {ACTIONS.map((value) => (
            <Button
              key={value}
              aria-pressed={action === value}
              className={cx(action === value && "border-ops-accent bg-ops-raised text-ops-accent")}
              onClick={() => {
                setAction(value);
                if (value === "dismiss") setReason("no_violation");
                else if (reason === "no_violation") setReason("");
              }}
            >
              {SANCTION_ACTION_LABELS[value]}
            </Button>
          ))}
        </div>
        <Select label="Motivo estructurado" value={reason} options={REASONS} placeholder="Motivo obligatorio…" onChange={setReason} />
        <textarea rows={2} value={note} aria-label="Nota interna" placeholder="Nota interna (opcional)" onChange={(event) => setNote(event.target.value)} className={cx(inputClass, "resize-none")} />
        <Button
          variant="primary"
          disabled={!action || !reason}
          onClick={async () => { if (action && reason && (await run(() => applySanction(item.id, action, reason, note), "Decisión aplicada."))) onClose(); }}
        >
          Aplicar decisión
        </Button>
      </section>
    </Drawer>
  );
}

export function ModerationView() {
  const { snapshot, search, go, run } = useAdmin();
  const rule = snapshot.moderationRule;
  const filter = FILTERS.find((item) => item.value === search.filter) ?? FILTERS[0]!;
  const rows = snapshot.moderation.filter(filter.test);
  const open = snapshot.moderation.find((item) => item.id === search.item);
  const keep = search.filter ? { filter: search.filter } : {};
  const save = (changes: Partial<typeof rule>) => run(() => setModerationRule({ ...rule, ...changes }), "Regla actualizada.");

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold">Trust &amp; Safety</h1>
      <Card title="Ocultamiento preventivo automático">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-72">
            <Switch label="Ocultar contenido al alcanzar el umbral" checked={rule.autoHideEnabled} onChange={(value) => save({ autoHideEnabled: value })} />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Button aria-label="Bajar umbral" disabled={!rule.autoHideEnabled || rule.threshold <= 1} onClick={() => save({ threshold: rule.threshold - 1 })}>−</Button>
            <span><strong>{rule.threshold}</strong> reportes</span>
            <Button aria-label="Subir umbral" disabled={!rule.autoHideEnabled || rule.threshold >= 20} onClick={() => save({ threshold: rule.threshold + 1 })}>+</Button>
          </div>
        </div>
      </Card>
      <Segmented label="Filtro" value={filter.value} options={FILTERS} onChange={(value) => go("moderation", { filter: value })} />
      <Card>
        {rows.length ? (
          <ul className="-m-2 divide-y divide-ops-line">
            {rows.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => go("moderation", { ...keep, item: item.id })} className="flex w-full flex-wrap items-center gap-2 p-2.5 text-left text-xs hover:bg-ops-raised">
                  <SeverityBadge severity={item.status === "resolved" ? "OK" : item.severity} />
                  <Badge>{KINDS[item.kind]}</Badge>
                  <span className="font-semibold">{item.authorName}</span>
                  <span className="min-w-40 flex-1 truncate text-ops-muted">{item.excerpt}</span>
                  <span className="tabular-nums">{item.reportCount} rep.</span>
                  {item.hidden ? <Badge tone="border-ops-p2/40 text-ops-p2">Oculto</Badge> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : <Empty>No hay reportes en este filtro.</Empty>}
      </Card>
      {open ? <ReviewDrawer key={open.id} item={open} onClose={() => go("moderation", keep)} /> : null}
    </div>
  );
}
