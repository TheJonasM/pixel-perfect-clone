import { Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, EyeOff, HelpCircle, MapPin, MoreHorizontal, PawPrint, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCommunityPrefs } from "@/lib/communityPrefs";
import { setAdHidden, toggleSavedOffer, findPublicAccount } from "@/services/communityService";
import type { SponsoredAd } from "@/types/community";
import { attempt, Photo, useDismiss, VerifiedSeal } from "./shared";
import { playSafely, prefersReducedMotion } from "./videoStore";

const menuItemClass = "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-white/10";

/** Muted loop that only plays while on screen and when autoplay is allowed. */
function AdVideo({ ad }: { ad: SponsoredAd }) {
  const { videoAutoplay } = useCommunityPrefs();
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    if (!videoAutoplay || prefersReducedMotion()) {
      video.pause();
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) playSafely(video);
      else video.pause();
    }, { threshold: 0.6 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [videoAutoplay]);

  return <video ref={ref} data-pf-video src={ad.mediaUrl} poster={ad.thumbnailUrl} muted loop playsInline preload="metadata" aria-label={ad.title} className="aspect-video w-full bg-slate-950 object-cover" />;
}

export function SponsoredFeedAd({ ad, hidden, saved }: { ad: SponsoredAd; hidden: boolean; saved: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = () => {
    setMenuOpen(false);
    setExplaining(false);
  };
  useDismiss(menuOpen, close, menuRef);

  if (hidden) {
    return (
      <div role="status" className="pf-bento-panel flex items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
        Anuncio ocultado
        <button type="button" onClick={() => attempt(() => setAdHidden(ad.id, false))} className="font-bold text-violet-600 hover:underline dark:text-violet-300">Deshacer</button>
      </div>
    );
  }

  return (
    <article aria-label={`Publicidad de ${ad.advertiser}`} className="pf-bento-panel">
      <header className="flex items-start gap-3 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200"><PawPrint className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">{findPublicAccount(ad.organizationId) ? (
              <Link to="/community/profile/$userId" params={{ userId: ad.organizationId }} className="truncate hover:text-violet-600 hover:underline dark:hover:text-violet-300">{ad.advertiser}</Link>
            ) : <span className="truncate">{ad.advertiser}</span>} <VerifiedSeal /></p>
          <p className="text-[11px] font-semibold text-slate-400">Publicidad · Aliado Verificado</p>
          <p className="flex items-center gap-1 text-[11px] text-slate-400"><MapPin className="h-3 w-3 text-rose-500" /> {ad.neighborhood} · a {ad.distanceKm} km</p>
        </div>
        <div ref={menuRef} className="relative">
          <button type="button" aria-label="Opciones del anuncio" aria-expanded={menuOpen} onClick={() => (menuOpen ? close() : setMenuOpen(true))} className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen ? (
            <div className="pf-card-floating pf-rise absolute right-0 top-full z-30 mt-1 w-64 p-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {explaining ? (
                <div className="space-y-2 p-2.5">
                  <p className="font-bold text-slate-900 dark:text-white">¿Por qué veo este anuncio?</p>
                  <ul className="space-y-1.5 font-medium">
                    <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-rose-500" /> Está cerca: {ad.neighborhood}, a {ad.distanceKm} km.</li>
                    <li className="flex gap-2"><PawPrint className="h-4 w-4 shrink-0 text-violet-500" /> Ofrece servicios afines a quienes cuidan mascotas.</li>
                    <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" /> {ad.advertiser} es un aliado verificado de PawFinds.</li>
                  </ul>
                </div>
              ) : (
                <>
                  <button type="button" onClick={() => setExplaining(true)} className={menuItemClass}><HelpCircle className="h-4 w-4" /> ¿Por qué veo este anuncio?</button>
                  <button type="button" onClick={() => { attempt(() => toggleSavedOffer(ad.id), saved ? "Oferta quitada de guardados" : "Oferta guardada"); close(); }} className={menuItemClass}>
                    <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} /> {saved ? "Quitar oferta guardada" : "Guardar oferta"}
                  </button>
                  <button type="button" onClick={() => { close(); attempt(() => setAdHidden(ad.id, true)); }} className={menuItemClass}><EyeOff className="h-4 w-4" /> Ocultar anuncio</button>
                </>
              )}
            </div>
          ) : null}
        </div>
      </header>

      <div className="space-y-1 px-4 pb-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ad.title}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">{ad.body}</p>
      </div>
      {ad.mediaType === "video" ? <AdVideo ad={ad} /> : <Photo src={ad.mediaUrl} alt={ad.title} className="aspect-video w-full" />}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">{ad.benefit}</p>
        <Link to="/organizations" className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-violet-500">
          {ad.cta} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
