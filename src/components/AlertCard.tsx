import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { faShareNodes, faPhone, faEye, faLocationDot, faClock, faPaw } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";
import { PetPhoto } from "./PetPhoto";
import { relativeDate } from "@/lib/data";
import { shareReport } from "@/lib/reports";
import type { Pin } from "@/lib/data";
import type { AlertStatus, PetAlert } from "@/types/alerts";

const SPECIES_LABEL = {
  dog: "Perro",
  cat: "Gato",
  other: "Otro",
} as const;

const STATUS_LABEL: Record<AlertStatus, string> = {
  lost: "Perdida",
  sighted: "Avistada",
  found: "Encontrada",
};

const STATUS_STYLE: Record<AlertStatus, string> = {
  lost: "bg-rose-500/90 text-white",
  sighted: "bg-amber-500/90 text-white",
  found: "bg-emerald-500/90 text-white",
};

type AlertCardProps =
  | { alert: PetAlert; distanceKm: number | null }
  | { pin: Pin };

export function AlertCard(props: AlertCardProps) {
  const item = "alert" in props
    ? {
        id: props.alert.id,
        name: props.alert.name,
        photo: props.alert.photo,
        species: props.alert.species,
        status: props.alert.status,
        urgency: props.alert.urgency,
        location: props.alert.location,
        createdAt: props.alert.createdAt,
        distance: props.distanceKm,
      }
    : {
        id: props.pin.id,
        name: props.pin.title,
        photo: props.pin.photo ?? props.pin.photoUrls[0],
        species: props.pin.species,
        status: props.pin.type === "sighting" ? "sighted" as const : props.pin.type,
        urgency: props.pin.urgency,
        location: props.pin.subtitle,
        createdAt: props.pin.createdAt,
        distance: props.pin.distanceKm,
      };
  const [timeLabel, setTimeLabel] = useState("Hace poco");

  useEffect(() => {
    setTimeLabel(relativeDate(item.createdAt));
  }, [item.createdAt]);

  const onShare = async () => {
    try {
      const result = await shareReport(item.id, item.name);
      if (result === "copied") toast.success("Enlace copiado");
    } catch (error) {
      console.error("No se pudo compartir la alerta.", error);
      toast.error("No se pudo copiar el enlace.");
    }
  };

  return (
    <article className="lift group flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-soft">
      <Link to="/alerts/$id" params={{ id: item.id }} className="flex min-h-0 flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {item.photo ? (
            <PetPhoto src={item.photo} alt={item.name} loading="lazy" width={816} height={816}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          ) : (
            <div className="grid h-full w-full place-items-center text-4xl text-muted-foreground"><Icon icon={faPaw} /></div>
          )}
          <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-soft ring-1 ring-white/70 ${STATUS_STYLE[item.status]}`}>
            {STATUS_LABEL[item.status]}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4 pb-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-lg font-extrabold">{item.name}</h3>
            {item.status === "lost" && (item.urgency === "high" || item.urgency === "critical") ? (
              <span className="shrink-0 rounded-full bg-coral/15 px-2.5 py-0.5 text-[11px] font-bold text-coral">Urgente</span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm capitalize text-muted-foreground">{SPECIES_LABEL[item.species]}</p>
          <div className="mt-auto flex flex-col gap-1 pt-3 text-xs text-muted-foreground">
            <span><Icon icon={faLocationDot} className="mr-1 text-coral" />{item.location} · {item.distance === null ? "Distancia no disponible" : `${item.distance} km`}</span>
            <span className="whitespace-nowrap"><Icon icon={faClock} className="mr-1" />{timeLabel}</span>
          </div>
        </div>
      </Link>
      <div className="mt-auto flex flex-col gap-2 p-4">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onShare} className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-muted px-2 text-[11px] font-semibold transition hover:bg-accent hover:text-accent-foreground"><Icon icon={faShareNodes} />Compartir</button>
          <Link to="/alerts/$id" params={{ id: item.id }} hash="contact" className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-muted px-2 text-[11px] font-semibold transition hover:bg-accent hover:text-accent-foreground"><Icon icon={faPhone} />Contactar</Link>
        </div>
        <Link to="/alerts/$id" params={{ id: item.id }} hash="sighting" className="inline-flex min-h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-navy px-3 text-[11px] font-semibold text-white transition hover:bg-navy/90 dark:bg-slate-800 dark:hover:bg-slate-700"><Icon icon={faEye} />Reportar avistamiento</Link>
      </div>
    </article>
  );
}
