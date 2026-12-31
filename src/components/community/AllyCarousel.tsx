import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { ORGANIZATIONS } from "@/services/organizationsService";
import { BRAND_GRADIENT, Photo } from "./shared";

const ALLIES = [
  { id: "org-velvet", name: "Spa Canino Velvet Paws", offer: "Peluquería 20% dto.", detail: "Baño, corte y mimos para que tu peludo vuelva a casa estrenando look." },
  { id: "org-huellas", name: "Clínica Veterinaria Huellas La Ceja", offer: "Urgencias 24h", detail: "Atención a cualquier hora para esos sustos que no esperan hasta mañana." },
  { id: "org-petmarket", name: "PetMarket La Ceja", offer: "Placas QR", detail: "Placas con código QR para que quien encuentre a tu mascota pueda avisarte." },
  { id: "org-bosque", name: "Bosque Feliz", offer: "Guardería Campestre", detail: "Zonas verdes, juego y compañía mientras tú no estás." },
].map((ally) => ({ ...ally, image: ORGANIZATIONS.find((item) => item.id === ally.id)?.coverImage ?? "" }));

const arrowClass = "pf-tip absolute! top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:scale-110 active:scale-95";

export function AllyCarousel() {
  const [index, setIndex] = useState(0);
  const ally = ALLIES[index]!;
  const move = (step: number) => setIndex((current) => (current + step + ALLIES.length) % ALLIES.length);

  return (
    <aside aria-label="Emprendimientos aliados" aria-roledescription="carrusel" className="pf-card-floating pf-card-accent">
      <div className="relative h-60 sm:h-72">
        <Photo key={ally.id} src={ally.image} alt={ally.name} className="pf-rise h-full w-full" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
        <p className={`absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-white shadow-lg ${BRAND_GRADIENT}`}>
          <BadgeCheck className="h-3.5 w-3.5 shrink-0" /> Aliado Verificado · Emprendimiento Aliado
        </p>
        <button type="button" aria-label="Aliado anterior" data-tip="Anterior" onClick={() => move(-1)} className={`${arrowClass} left-3`}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button type="button" aria-label="Aliado siguiente" data-tip="Siguiente" onClick={() => move(1)} className={`pf-tip-end ${arrowClass} right-3`}>
          <ChevronRight className="h-5 w-5" />
        </button>
        <div aria-live="polite" className="pointer-events-none absolute inset-x-4 bottom-3 text-white">
          <p className="text-2xl font-extrabold leading-tight drop-shadow">{ally.offer}</p>
          <h3 className="text-sm font-semibold text-white/90">{ally.name}</h3>
        </div>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <p className="text-sm text-slate-600 dark:text-slate-300">{ally.detail}</p>
        <Link to="/organizations" className={`group/ally flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-center text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:scale-95 ${BRAND_GRADIENT}`}>
          Más información en Organizaciones <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover/ally:translate-x-1" />
        </Link>
        <div className="flex items-center justify-center gap-1.5">
          {ALLIES.map((item, position) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ver ${item.name}`}
              aria-current={position === index}
              onClick={() => setIndex(position)}
              className={`h-2 rounded-full transition-all ${position === index ? `w-6 ${BRAND_GRADIENT}` : "w-2 bg-slate-300 hover:bg-violet-300 dark:bg-white/20"}`}
            />
          ))}
        </div>
        <p className="text-center text-[11px] text-slate-400">Beneficios de demostración.</p>
      </div>
    </aside>
  );
}
