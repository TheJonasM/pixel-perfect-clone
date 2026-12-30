import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { faShareNodes, faPhone, faEye, faLocationDot, faClock, faPaw } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";
import { PetPhoto } from "./PetPhoto";
import { PIN_META, STATUS_STYLE, URGENCY_STYLE, type Pin, type Status, type Urgency } from "@/lib/data";
import { shareReport } from "@/lib/reports";

const SPECIES_LABEL = {
  dog: "Perro",
  cat: "Gato",
  other: "Otro",
} as const;
const STATUS_LABEL: Record<Status, string> = {
  pending: "Pendiente",
  active: "Activa",
  reunited: "Reunida",
};
const URGENCY_LABEL: Record<Urgency, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  critical: "Crítica",
};

export function AlertCard({ pin }: { pin: Pin }) {
  const onShare = async () => {
    const r = await shareReport(pin.id, pin.title);
    if (r === "copied") toast.success("Enlace copiado");
  };
  return (
    <article className="lift group flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-soft">
      <Link to="/alerts/$id" params={{ id: pin.id }} className="flex min-h-0 flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {pin.photo ? (
            <PetPhoto src={pin.photo} alt={pin.title} loading="lazy" width={816} height={816}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          ) : (
            <div className="grid h-full w-full place-items-center text-4xl text-muted-foreground"><Icon icon={faPaw} /></div>
          )}
          <div className="absolute left-3 top-3 flex gap-1.5">
            <span className="glass rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color: PIN_META[pin.type].color }}>
              ● {PIN_META[pin.type].label}
            </span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize shadow-soft ring-1 ring-white/70 ${pin.status === "active" ? "bg-navy/90 text-white" : STATUS_STYLE[pin.status]}`}>{STATUS_LABEL[pin.status]}</span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4 pb-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-lg font-extrabold">{pin.title}</h3>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${URGENCY_STYLE[pin.urgency]}`}>{URGENCY_LABEL[pin.urgency]}</span>
          </div>
          <p className="mt-0.5 text-sm capitalize text-muted-foreground">{SPECIES_LABEL[pin.species]}</p>
          <div className="mt-auto flex flex-col gap-1 pt-3 text-xs text-muted-foreground">
            <span><Icon icon={faLocationDot} className="mr-1 text-coral" />{pin.subtitle} · {pin.distanceKm === null ? "Distancia no disponible" : `${pin.distanceKm} km`}</span>
            <span><Icon icon={faClock} className="mr-1" />{pin.date}</span>
          </div>
        </div>
      </Link>
      <div className="mt-auto flex flex-col gap-2 p-4">
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onShare} className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-muted px-2 text-[11px] font-semibold transition hover:bg-accent hover:text-accent-foreground"><Icon icon={faShareNodes} />Compartir</button>
          <Link to="/alerts/$id" params={{ id: pin.id }} hash="contact" className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-muted px-2 text-[11px] font-semibold transition hover:bg-accent hover:text-accent-foreground"><Icon icon={faPhone} />Contactar</Link>
        </div>
        <Link to="/report" className="inline-flex min-h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-navy px-3 text-[11px] font-semibold text-white transition hover:bg-navy/90 dark:bg-slate-800 dark:hover:bg-slate-700"><Icon icon={faEye} />Reportar avistamiento</Link>
      </div>
    </article>
  );
}
