import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Heart, MapPin, Newspaper } from "lucide-react";
import { isInterestedInEvent, NEXT_EVENT, setEventInterest } from "@/services/communityService";
import { CommunityModal } from "./CommunityModal";
import { attempt, Avatar, BRAND_GRADIENT, Photo } from "./shared";

/** News-style teaser; the full story lives in Eventos y Noticias. */
export function EventPreviewModal({ onClose }: { onClose: () => void }) {
  const [interested, setInterested] = useState(isInterestedInEvent);
  const toggle = () => {
    const next = !interested;
    if (attempt(() => setEventInterest(next), next ? "Anotamos tu interés" : "Quitamos tu interés")) setInterested(next);
  };

  return (
    <CommunityModal
      title={NEXT_EVENT.title}
      description={`${NEXT_EVENT.weekday} ${NEXT_EVENT.day} · ${NEXT_EVENT.place}`}
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><Newspaper className="h-5 w-5" /></span>}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            aria-pressed={interested}
            onClick={toggle}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold transition active:scale-95 ${interested ? "border-rose-500 bg-rose-500 text-white" : "border-rose-300 text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/15"}`}
          >
            <Heart key={String(interested)} className={`h-4 w-4 ${interested ? "pf-pop fill-current" : ""}`} /> {interested ? "Te interesa" : "Me interesa"}
          </button>
          <Link to="/events" className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5 active:scale-95 ${BRAND_GRADIENT}`}>
            Ver más información en Eventos y Noticias <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        </>
      }
    >
      <article className="space-y-4">
        <Photo src={NEXT_EVENT.image} alt={NEXT_EVENT.title} className="h-56 w-full rounded-2xl sm:h-64" />
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-rose-500">{NEXT_EVENT.kicker}</p>
        <p className="text-lg font-bold leading-snug text-slate-900 dark:text-white">{NEXT_EVENT.teaser}</p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{NEXT_EVENT.detail}</p>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">Aliados presentes</p>
          <ul className="flex flex-wrap gap-2">
            {NEXT_EVENT.allies.map((ally) => (
              <li key={ally} className="rounded-full border border-violet-200/80 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-300/20 dark:text-violet-200">{ally}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400"><MapPin className="h-4 w-4 text-rose-500" /> {NEXT_EVENT.place}</p>
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {NEXT_EVENT.attendees.map((person) => <Avatar key={person.name} src={person.avatar} name={person.name} className="h-7 w-7 ring-2 ring-white dark:ring-slate-900" />)}
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">+{NEXT_EVENT.neighbors + (interested ? 1 : 0)} vecinos</p>
          </div>
        </div>
      </article>
    </CommunityModal>
  );
}
