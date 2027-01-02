import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { setAdHidden } from "@/services/communityService";
import type { SponsoredAd } from "@/types/community";
import { attempt, Photo, VerifiedSeal } from "./shared";

export function RightRailAds({ ads }: { ads: SponsoredAd[] }) {
  if (!ads.length) return null;

  return (
    <section aria-label="Publicidad" className="pf-bento-panel space-y-2 p-5">
      <h2 className="text-xs font-bold uppercase tracking-wide text-slate-400">Publicidad</h2>
      <ul className="space-y-1">
        {ads.map((ad) => (
          <li key={ad.id} className="relative">
            <Link to="/organizations" className="group -mx-2 flex gap-3 rounded-2xl p-2 pr-9 transition hover:bg-slate-100/80 dark:hover:bg-white/[0.05]">
              <Photo src={ad.thumbnailUrl} alt="" className="h-14 w-14 shrink-0 rounded-2xl" />
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white"><span className="truncate">{ad.title}</span> <VerifiedSeal /></span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{ad.body}</span>
                <span className="block truncate text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">{ad.benefit}</span>
              </span>
            </Link>
            <span className="absolute right-0 top-2">
              <button type="button" aria-label={`Ocultar anuncio de ${ad.advertiser}`} data-tip="No me interesa" onClick={() => attempt(() => setAdHidden(ad.id, true))} className="pf-tip pf-tip-top pf-tip-end grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-200/80 dark:hover:bg-white/10">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
