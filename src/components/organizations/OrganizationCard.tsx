import { Heart, MapPin, QrCode, ScanLine, ShieldCheck, Siren, Sparkles, Star } from "lucide-react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import type { Organization } from "@/types/organizations";
import { ACCENTS, accentStyle, CATEGORY_META, openStatus, orgAccent, OrgImage, VerifiedTitle, type AccentKey } from "./shared";

function topBadge(org: Organization) {
  if (org.badge === "PawFinds Select") return { label: "PawFinds Select", icon: Sparkles };
  if (org.is24h) return { label: "Urgencias 24h", icon: Siren };
  if (org.isSafePoint) return { label: "Punto Seguro QR", icon: QrCode };
  return { label: org.badge, icon: ShieldCheck };
}

const photoPill =
  "inline-flex items-center gap-1 rounded-full border border-white/25 bg-slate-950/45 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md";

export function OrganizationCard({ org, safePointView, favorite, selected, onHover, onOpen, onToggleFavorite }: {
  org: Organization;
  safePointView: boolean;
  favorite: boolean;
  selected: boolean;
  onHover: (id: string | null) => void;
  onOpen: (id: string, booking: boolean) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const badge = topBadge(org);
  const accent = orgAccent(org, safePointView);
  const CategoryIcon = CATEGORY_META[org.category].icon;
  const capabilities: { label: string; icon: typeof QrCode; accent: AccentKey }[] = [
    ...(org.is24h ? [{ label: "Urgencias", icon: Siren, accent: "emergency" as const }] : []),
    ...(org.hasMicrochipReader ? [{ label: "Lector microchip", icon: ScanLine, accent: "shelter" as const }] : []),
    ...(org.isSafePoint ? [{ label: "Recepción QR", icon: QrCode, accent: "safe_point" as const }] : []),
  ];
  const chips = capabilities.length ? capabilities : [{ label: org.services[0]!, icon: CategoryIcon, accent }];

  return (
    <article
      id={`card-${org.id}`}
      onMouseEnter={() => onHover(org.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(org.id)}
      onBlur={() => onHover(null)}
      className={`pf-card-floating group flex h-full scroll-mt-24 flex-col ${selected ? "outline-2 outline-violet-500" : ""}`}
    >
      <div aria-hidden="true" className="h-[2px] shrink-0" style={{ background: ACCENTS[accent] }} />
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden">
        <OrgImage org={org} className="transition-transform duration-500 motion-safe:group-hover:scale-[1.04]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/70 to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-md dark:bg-slate-900/90 dark:text-white">
          <span style={accentStyle(accent)} className="pf-accent-soft grid h-4 w-4 place-items-center rounded-full"><badge.icon className="h-2.5 w-2.5" /></span>
          {badge.label}
        </span>
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={favorite ? `Quitar ${org.name} de favoritos` : `Guardar ${org.name} en favoritos`}
          onClick={() => onToggleFavorite(org.id)}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-slate-700 shadow-md transition motion-safe:hover:scale-110 dark:bg-slate-900/90 dark:text-slate-100"
        >
          <Heart className={`h-4 w-4 ${favorite ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1.5">
          <span className={photoPill}>
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {org.rating.toFixed(1)}
            <span className="font-medium text-white/80">({org.reviewsCount})</span>
          </span>
          <span className={photoPill}><MapPin className="h-3 w-3" /> {org.distanceKm.toFixed(1)} km</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <VerifiedTitle as="h2" name={org.name} verified={org.verified} className="text-sm font-bold leading-snug tracking-tight text-slate-900 dark:text-white" />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {org.neighborhood} ·{" "}
          <span className={`font-bold ${org.isOpenNow ? "text-emerald-600 dark:text-emerald-400" : ""}`}>{openStatus(org)}</span>
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <li key={chip.label} style={accentStyle(chip.accent)} className="pf-accent-soft inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold">
              <chip.icon className="h-3 w-3" /> {chip.label}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex gap-2 pt-2">
          <button type="button" onClick={() => onOpen(org.id, false)} className={`${secondaryButtonClass} flex-1 px-3 text-xs`}>Ver ficha</button>
          <button type="button" onClick={() => onOpen(org.id, true)} className={`${primaryButtonClass} flex-1 px-3 py-2 text-xs`}>Agendar</button>
        </div>
      </div>
    </article>
  );
}
