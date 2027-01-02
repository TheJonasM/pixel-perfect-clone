import { Bot, GraduationCap, Lock } from "lucide-react";
import { useState } from "react";
import { replyTicket, resolveTicket, teachRastro } from "@/services/adminService";
import type { EscalationReason, SupportTicket, TicketQueue } from "@/types/admin";
import { PiiBlock } from "./CaseDrawer";
import { useAdmin } from "./useAdmin";
import { Badge, Button, Card, Empty, Modal, Segmented, SeverityBadge, cx, formatDate, formatDue, inputClass } from "./ui";

const QUEUES: { id: TicketQueue; label: string }[] = [
  { id: "rescue_p1", label: "Rescate P1" },
  { id: "qr_support", label: "Placas QR y Soporte" },
  { id: "b2b", label: "Aliados B2B" },
  { id: "fraud", label: "Fraude / Seguridad" },
];

const REASONS: Record<EscalationReason, string> = {
  emergency: "Emergencia",
  human_requested: "Pidió humano",
  low_confidence: "Baja confianza IA",
  possible_scam: "Posible estafa",
};

const MACROS: Record<string, (name: string) => string> = {
  "/rescate": (name) => `Hola ${name}, activamos el protocolo de rescate. Confírmanos el último punto donde se vio a tu mascota y mantén el teléfono disponible.`,
  "/placa-qr": (name) => `Hola ${name}, revisemos tu placa QR: abre Mis mascotas, entra al perfil y confirma que el contacto de emergencia esté al día.`,
  "/verificacion": (name) => `Hola ${name}, para proteger tu cuenta necesitamos verificar que eres el tutor. No compartas códigos ni hagas pagos a terceros.`,
  "/aliado": (name) => `Hola ${name}, vamos a conectarte con un aliado PawFinds cercano. Te confirmamos disponibilidad antes de compartir tus datos.`,
};

function TeachModal({ ticket, answer, onClose }: { ticket: SupportTicket; answer: string; onClose: () => void }) {
  const { run } = useAdmin();
  const [title, setTitle] = useState(ticket.subject);
  const [body, setBody] = useState(answer);
  return (
    <Modal title="Enseñar a Rastro → Knowledge Base" onClose={onClose}>
      <input value={title} aria-label="Título" onChange={(event) => setTitle(event.target.value)} className={inputClass} />
      <textarea rows={5} value={body} aria-label="Respuesta que Rastro debe aprender" onChange={(event) => setBody(event.target.value)} className={cx(inputClass, "resize-none")} />
      <p className="text-xs text-ops-muted">Queda como propuesta editorial pendiente de revisión.</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="primary"
          disabled={!title.trim() || !body.trim()}
          onClick={async () => { if (await run(() => teachRastro(ticket.code, title, body), "Propuesta enviada a revisión.")) onClose(); }}
        >
          Crear propuesta
        </Button>
      </div>
    </Modal>
  );
}

function Conversation({ ticket }: { ticket: SupportTicket }) {
  const { run } = useAdmin();
  const [mode, setMode] = useState<"reply" | "internal">("reply");
  const [text, setText] = useState("");
  const internal = mode === "internal";
  const firstName = ticket.userName.split(" ")[0]!;
  // Escribir una macro completa la reemplaza por su texto.
  const write = (value: string) => setText(MACROS[value.trim()]?.(firstName) ?? value);

  return (
    <Card title={`${ticket.code} · ${ticket.subject}`}>
      <div className="rounded-lg border border-ops-accent/40 bg-ops-raised p-3">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-ops-accent"><Bot className="h-3.5 w-3.5" /> Resumen Handoff de Rastro</p>
        <ul className="list-disc space-y-1 pl-4 text-xs">{ticket.handoff.map((point) => <li key={point}>{point}</li>)}</ul>
      </div>
      <ol className="my-3 max-h-[40vh] space-y-2 overflow-y-auto">
        {ticket.messages.map((message) => (
          <li
            key={message.id}
            className={cx(
              "max-w-[85%] rounded-lg border p-2.5 text-xs",
              message.internal ? "border-ops-note/50 bg-ops-note/10" : "border-ops-line",
              message.author === "operator" && "ml-auto",
            )}
          >
            <p className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-ops-muted">
              {message.internal ? <><Lock className="h-3 w-3 text-ops-note" /> Nota interna · </> : null}
              {message.authorName} · {formatDate(message.at)}
            </p>
            {message.text}
          </li>
        ))}
      </ol>
      {ticket.status === "resolved" ? <Badge tone="border-ops-ok/40 text-ops-ok">Ticket resuelto</Badge> : (
        <div className={cx("space-y-2 rounded-lg border p-2.5", internal ? "border-ops-note/60 bg-ops-note/10" : "border-ops-line")}>
          <Segmented label="Tipo de mensaje" value={mode} onChange={setMode} options={[{ value: "reply", label: "Responder al usuario" }, { value: "internal", label: "Nota interna" }]} />
          {internal ? <p className="text-[11px] font-semibold text-ops-note">Invisible para el usuario.</p> : null}
          <textarea rows={3} value={text} aria-label={internal ? "Nota interna" : "Respuesta al usuario"} placeholder="Escribe o usa /rescate, /placa-qr, /verificacion, /aliado" onChange={(event) => write(event.target.value)} className={cx(inputClass, "resize-none")} />
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(MACROS).map((macro) => <Button key={macro} onClick={() => write(macro)}>{macro}</Button>)}
            <Button onClick={() => setText(ticket.draft)}>Usar borrador sugerido</Button>
            <Button
              variant="primary"
              className="ml-auto"
              disabled={!text.trim()}
              onClick={async () => { if (await run(() => replyTicket(ticket.code, text, internal), internal ? "Nota guardada." : "Respuesta enviada.")) setText(""); }}
            >
              {internal ? "Guardar nota" : "Enviar"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function ContextPanel({ ticket }: { ticket: SupportTicket }) {
  const { can, go, run } = useAdmin();
  const [teaching, setTeaching] = useState(false);
  const lastReply = [...ticket.messages].reverse().find((item) => item.author === "operator" && !item.internal);
  return (
    <Card title="Contexto 360°">
      <div className="space-y-3">
        <div>
          <p className="font-semibold">{ticket.userName}</p>
          <Badge>{ticket.trustTier}</Badge>
        </div>
        <PiiBlock key={ticket.code} subject={{ type: "ticket", id: ticket.code }} masked={ticket.contact} />
        <ul className="space-y-1.5">
          {ticket.pets.map((pet) => (
            <li key={pet.pawfindsId} className="rounded-lg border border-ops-line p-2.5 text-xs">
              <p className="font-semibold">{pet.name} · {pet.pawfindsId}</p>
              <p className="text-ops-muted">QR {pet.qrActive ? "activo" : "inactivo"} · PawFinds Live {pet.liveGps ? "conectado" : "sin señal"}</p>
            </li>
          ))}
        </ul>
        {ticket.caseId ? <Button className="w-full" disabled={!can("cases")} onClick={() => go("cases", { case: ticket.caseId! })}>Ir a {ticket.caseId}</Button> : null}
        <Button variant="primary" className="w-full" disabled={ticket.status === "resolved"} onClick={() => run(() => resolveTicket(ticket.code), `${ticket.code} resuelto.`)}>Resolver</Button>
        <Button className="w-full" onClick={() => setTeaching(true)}><GraduationCap className="h-3.5 w-3.5" /> Enseñar a Rastro → Knowledge Base</Button>
      </div>
      {teaching ? <TeachModal ticket={ticket} answer={lastReply?.text ?? ticket.draft} onClose={() => setTeaching(false)} /> : null}
    </Card>
  );
}

export function SupportDeskView() {
  const { snapshot, search, go } = useAdmin();
  const ordered = [...snapshot.tickets].sort((left, right) => left.status.localeCompare(right.status) || left.slaDueAt.localeCompare(right.slaDueAt));
  // `escalations` llega desde el KPI de Rastro: solo lo que sigue abierto.
  const visible = search.filter === "escalations" ? ordered.filter((item) => item.status === "open") : ordered;
  const ticket = visible.find((item) => item.code === search.item) ?? visible[0];

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold">Mesa de Apoyo</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] 2xl:grid-cols-[17rem_minmax(0,1fr)_19rem]">
        <div className="space-y-3">
          {QUEUES.map((queue) => {
            const items = visible.filter((item) => item.queue === queue.id);
            return (
              <Card key={queue.id} title={`${queue.label} (${items.filter((item) => item.status === "open").length})`}>
                {items.length ? (
                  <ul className="-m-2 space-y-1">
                    {items.map((item) => (
                      <li key={item.code}>
                        <button
                          type="button"
                          aria-current={item.code === ticket?.code}
                          onClick={() => go("support", { item: item.code, ...(search.filter ? { filter: search.filter } : {}) })}
                          className={cx("w-full space-y-1 rounded-lg p-2 text-left text-xs hover:bg-ops-raised", item.code === ticket?.code && "bg-ops-raised")}
                        >
                          <span className="flex items-center gap-1.5">
                            <SeverityBadge severity={item.status === "resolved" ? "OK" : item.severity} />
                            <span className="font-semibold">{item.code}</span>
                          </span>
                          <span className="block truncate">{item.subject}</span>
                          <span className="flex justify-between gap-2 text-ops-muted">
                            <span>{REASONS[item.reason]}</span>
                            <span className={cx(item.status === "open" && new Date(item.slaDueAt).getTime() < Date.now() && "font-semibold text-ops-p1")}>
                              {item.status === "resolved" ? "Resuelto" : `SLA ${formatDue(item.slaDueAt)}`}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-xs text-ops-muted">Cola vacía.</p>}
              </Card>
            );
          })}
        </div>
        {ticket ? (
          <>
            <Conversation key={ticket.code} ticket={ticket} />
            <div className="lg:col-start-2 2xl:col-start-auto"><ContextPanel key={ticket.code} ticket={ticket} /></div>
          </>
        ) : <Card><Empty>No hay escalaciones.</Empty></Card>}
      </div>
    </div>
  );
}
