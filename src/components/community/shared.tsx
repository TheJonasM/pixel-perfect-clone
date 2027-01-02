import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck, Check, CircleAlert, CircleCheck, Clock, Dog, Heart, MapPin, MessageCircle, Music2,
  PawPrint, Pause, Play, ShieldCheck, Stethoscope, HouseHeart, HeartHandshake, UserCheck, UserPlus, Users,
} from "lucide-react";
import { initials, useSession } from "@/hooks/use-session";
import { COMMUNITY_CHANGE_EVENT, findPublicAccount, getCommunityAvatar, GIF_CATALOG, ME_ID, MESSAGE_TARGET_KEY, publicUserIdByName, setRelation, TRACK_CATALOG } from "@/services/communityService";
import type {
  CommunityGif, CommunityMember, CommunityStory, CommunityTrack, ReactionType, StickerPosition, StoryFilter, StoryLayout,
} from "@/types/community";
import { CareReactionIcon, PawFindsReactionIcon, TreatReactionIcon } from "./icons";

export const BRAND_GRADIENT = "bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6]";

/* ---------- Notices ---------- */

const NOTICE_EVENT = "pawfinds:community-notice";
type NoticeTone = "success" | "error";

export function notify(message: string, tone: NoticeTone = "success") {
  window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: { message, tone } }));
}

/** Short confirmations at the bottom, so they never cover a story or a modal. */
export function NoticeHost() {
  const [mounted, setMounted] = useState(false);
  const [notice, setNotice] = useState<{ message: string; tone: NoticeTone } | null>(null);

  useEffect(() => {
    let timer = 0;
    const show = (event: Event) => {
      const { detail } = event as CustomEvent<{ message: string; tone: NoticeTone }>;
      setNotice(detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(null), Math.max(2600, detail.message.length * 65));
    };
    setMounted(true);
    window.addEventListener(NOTICE_EVENT, show);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(NOTICE_EVENT, show);
    };
  }, []);

  if (!mounted) return null;
  return createPortal(
    <div role="status" className="pointer-events-none fixed bottom-6 left-1/2 z-[1400] flex w-max max-w-[92vw] -translate-x-1/2 justify-center">
      {notice ? (
        <p className="pf-rise flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl ring-1 ring-white/10 dark:bg-slate-800">
          {notice.tone === "error" ? <CircleAlert className="h-4 w-4 shrink-0 text-rose-400" /> : <CircleCheck className="h-4 w-4 shrink-0 text-emerald-400" />}
          {notice.message}
        </p>
      ) : null}
    </div>,
    document.body,
  );
}

/** Runs a persistence action and surfaces its result; returns false on failure. */
export function attempt(action: () => void, success?: string): boolean {
  try {
    action();
    if (success) notify(success);
    return true;
  } catch (error) {
    console.error("No se pudo actualizar la comunidad.", error);
    notify(error instanceof Error ? error.message : "No se pudo guardar el cambio.", "error");
    return false;
  }
}

export async function copyLink(url: string, success?: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    if (success) notify(success);
    return true;
  } catch (error) {
    console.error("No se pudo copiar el enlace.", error);
    notify("No se pudo copiar el enlace en este navegador.", "error");
    return false;
  }
}

/** Closes a popover on outside tap or Escape. */
export function useDismiss(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) closeRef.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref]);
}

export function useMe() {
  const { user } = useSession();
  const [communityAvatar, setCommunityAvatar] = useState("");
  useEffect(() => {
    const sync = () => {
      try {
        setCommunityAvatar(getCommunityAvatar());
      } catch (error) {
        console.error("No se pudo leer la foto de Comunidad.", error);
      }
    };
    sync();
    window.addEventListener(COMMUNITY_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMMUNITY_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const name = user?.displayName || "Valentina Ríos";
  const handle = name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim().replace(/\s+/g, ".");
  const verified = Boolean(user?.verified);
  // Role seals are only granted to verified accounts.
  const roleBadge = !verified ? undefined
    : user?.communityRole === "Rescatista" ? "Rescatista"
    : user?.communityRole === "Veterinaria / Refugio" ? "Refugio Aliado"
    : undefined;
  return { name, handle, avatar: communityAvatar || user?.photoURL || "", verified, roleBadge, city: user?.city ?? "" };
}

const ROLE_BADGES: Record<string, { icon: typeof ShieldCheck; tone: string }> = {
  "Vet Verificado": { icon: Stethoscope, tone: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200" },
  "Refugio Aliado": { icon: HouseHeart, tone: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200" },
  Rescatista: { icon: ShieldCheck, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200" },
  Voluntaria: { icon: HeartHandshake, tone: "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200" },
};

export const isRoleBadge = (badge: string | undefined): badge is string => Boolean(badge && badge in ROLE_BADGES);

/** Verified role seal; renders nothing for ordinary neighbors. */
export function RoleBadge({ badge }: { badge: string | undefined }) {
  if (!isRoleBadge(badge)) return null;
  const { icon: Icon, tone } = ROLE_BADGES[badge]!;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 align-middle text-[10px] font-bold ${tone}`}>
      <Icon aria-hidden="true" className="h-3 w-3" /> {badge}
    </span>
  );
}

export function profileFor(name: string, avatar: string, members: CommunityMember[], me: ReturnType<typeof useMe>): Profile {
  if (name === me.name) return { ...me, userId: ME_ID, badge: "Tu perfil", member: undefined, self: true };
  const member = members.find((item) => item.name === name);
  const userId = publicUserIdByName(name, members);
  if (member) return { userId, name, handle: member.handle, avatar: member.avatar, verified: member.verified, badge: member.badge, member, self: false };
  const account = findPublicAccount(userId);
  return { userId, name, handle: account?.handle ?? name.toLowerCase().replace(/\s+/g, "."), avatar, verified: Boolean(account), badge: account?.badge ?? "Vecino", member: undefined, self: false };
}

/** Profile of the author of a Short or video: the user, a neighbor or an account. */
export function authorProfile(authorId: string, members: CommunityMember[], me: ReturnType<typeof useMe>): Profile {
  if (authorId === ME_ID) return { ...me, userId: ME_ID, badge: "Tu perfil", member: undefined, self: true };
  const member = members.find((item) => item.id === authorId);
  if (member) return { userId: member.id, name: member.name, handle: member.handle, avatar: member.avatar, verified: member.verified, badge: member.badge, member, self: false };
  const account = findPublicAccount(authorId) ?? findPublicAccount("pawfinds")!;
  return { userId: account.userId, name: account.displayName, handle: account.handle, avatar: account.avatarUrl, verified: true, badge: account.badge, member: undefined, self: false };
}

/* ---------- Images ---------- */

function useFailed(src: string) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return [!src || failedSrc === src, () => setFailedSrc(src)] as const;
}

export function Avatar({ src, name, className = "h-10 w-10" }: { src: string; name: string; className?: string }) {
  const [failed, onError] = useFailed(src);
  return failed ? (
    <span role="img" aria-label={name} className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-200 to-violet-300 text-xs font-bold text-violet-900 dark:from-rose-500/40 dark:to-violet-600/50 dark:text-white ${className}`}>
      {initials(name)}
    </span>
  ) : (
    <img src={src} alt={name} loading="lazy" onError={onError} className={`shrink-0 rounded-full object-cover ${className}`} />
  );
}

/** Lift and coral-to-violet halo shared by every clickable person avatar. */
export const AVATAR_FLOAT = "rounded-full transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:ring-2 hover:ring-violet-400/80 hover:shadow-[0_0_14px_rgba(244,63,94,0.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100";

/** Hover highlight for a person's name, on light and dark surfaces. */
export const NAME_LINK = "transition-colors hover:text-violet-600 hover:underline aria-expanded:text-violet-600 dark:hover:text-violet-300 dark:aria-expanded:text-violet-300";
export const NAME_LINK_ON_DARK = "transition-colors hover:text-violet-300 hover:underline aria-expanded:text-violet-300";

/** Photo with a gradient fallback. The parent or className sets the size. */
export function Photo({ src, alt, className = "", style }: { src: string; alt: string; className?: string; style?: CSSProperties }) {
  const [failed, onError] = useFailed(src);
  return failed ? (
    <div role="img" aria-label={alt} className={`grid place-items-center bg-gradient-to-br from-rose-200 to-violet-300 text-white dark:from-rose-500/40 dark:to-violet-600/50 ${className}`}>
      <PawPrint className="h-10 w-10 max-h-[60%] max-w-[60%]" />
    </div>
  ) : (
    <img src={src} alt={alt} loading="lazy" onError={onError} style={style} className={`object-cover ${className}`} />
  );
}

/** Animated pet scene from the catalog. Tapping pauses it. */
export function GifScene({ gif, className = "" }: { gif: CommunityGif; className?: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      aria-label={`${paused ? "Reanudar" : "Pausar"} animación: ${gif.title}`}
      onClick={() => setPaused((value) => !value)}
      className={`relative block overflow-hidden rounded-2xl ${className}`}
    >
      <Photo src={gif.image} alt={gif.title} className={`h-full w-full pf-gif-${gif.motion} ${paused ? "pf-gif-paused" : ""}`} />
      <span className="absolute bottom-2 left-2 rounded-md bg-slate-950/70 px-1.5 py-0.5 text-[10px] font-bold text-white">GIF</span>
    </button>
  );
}

/** A GIF reference: either a catalog id or an uploaded file. */
export function GifMedia({ value, className = "" }: { value: string; className?: string }) {
  const gif = GIF_CATALOG.find((item) => item.id === value);
  return gif ? <GifScene gif={gif} className={className} /> : <Photo src={value} alt="GIF" className={`rounded-2xl ${className}`} />;
}

export function GifPicker({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {GIF_CATALOG.map((gif) => (
        <button
          key={gif.id}
          type="button"
          aria-pressed={selected === gif.id}
          onClick={() => onSelect(gif.id)}
          className={`relative overflow-hidden rounded-2xl ring-2 transition ${selected === gif.id ? "ring-violet-500" : "ring-transparent hover:ring-violet-300"}`}
        >
          <Photo src={gif.image} alt="" className={`h-20 w-full pf-gif-${gif.motion}`} />
          <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-950/80 to-transparent px-2 pb-1 pt-4 text-left text-[10px] font-semibold text-white">{gif.title}</span>
          {selected === gif.id ? <Check className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full bg-violet-600 p-0.5 text-white" /> : null}
        </button>
      ))}
    </div>
  );
}

/* ---------- Music ---------- */

export function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden="true" className={`pf-eq ${playing ? "pf-eq-playing" : ""}`}>
      <span /><span /><span /><span />
    </span>
  );
}

export function TrackPicker({ selected, onSelect }: { selected: CommunityTrack | null; onSelect: (track: CommunityTrack | null) => void }) {
  return (
    <div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {TRACK_CATALOG.map((track) => {
          const active = selected?.title === track.title;
          return (
            <li key={track.title}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(active ? null : track)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition hover:-translate-y-0.5 ${active ? "border-violet-500 bg-violet-50 dark:bg-violet-500/15" : "border-slate-200/90 hover:border-violet-300 dark:border-white/10"}`}
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white ${BRAND_GRADIENT}`}>
                  {active ? <Equalizer playing /> : <Music2 className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold text-slate-800 dark:text-slate-100">{track.title}</span>
                  <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{track.artist} · {track.duration}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-slate-400">Canciones de demostración: la vista previa es visual, sin audio.</p>
    </div>
  );
}

const PREVIEW_SECONDS = 30;

export function MusicPill({ track }: { track: CommunityTrack }) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => Math.min(value + 0.25, PREVIEW_SECONDS)), 250);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (elapsed >= PREVIEW_SECONDS) {
      setPlaying(false);
      setElapsed(0);
    }
  }, [elapsed]);

  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-full border border-violet-200/80 bg-violet-50/70 py-1.5 pl-1.5 pr-4 transition hover:border-violet-400 dark:border-violet-300/20 dark:bg-violet-500/10">
      <button
        type="button"
        aria-label={playing ? `Pausar ${track.title}` : `Reproducir ${track.title} (vista previa sin audio)`}
        onClick={() => setPlaying((value) => !value)}
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-white transition hover:scale-110 ${BRAND_GRADIENT}`}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <p className="min-w-0 flex-1 truncate text-xs text-slate-600 dark:text-slate-300">
        <span className="font-bold text-slate-900 dark:text-white">{track.title}</span> · {track.artist}
      </p>
      <span className="text-violet-600 dark:text-violet-300"><Equalizer playing={playing} /></span>
      <span aria-hidden="true" className={`absolute bottom-0 left-0 h-0.5 ${BRAND_GRADIENT}`} style={{ width: `${(elapsed / PREVIEW_SECONDS) * 100}%` }} />
    </div>
  );
}

/** Floating "now playing" widget drawn over a story. */
export function StoryMusicWidget({ track, playing, onToggle }: { track: { title: string; artist: string }; playing: boolean; onToggle?: () => void }) {
  const content = (
    <>
      <span aria-hidden="true" className={`pf-disc ${playing ? "" : "pf-disc-paused"}`} />
      <span className="min-w-0 text-left">
        <span className="block truncate text-xs font-bold">{track.title}</span>
        <span className="block truncate text-[10px] text-white/70">{track.artist}</span>
      </span>
      <Equalizer playing={playing} />
      {onToggle ? (playing ? <Pause className="h-3.5 w-3.5 shrink-0" /> : <Play className="h-3.5 w-3.5 shrink-0" />) : null}
    </>
  );
  const className = "inline-flex max-w-full items-center gap-2 rounded-full bg-slate-950/60 py-1.5 pl-1.5 pr-3 text-white ring-1 ring-white/20 backdrop-blur";
  return onToggle ? (
    <button type="button" aria-label={playing ? `Pausar ${track.title}` : `Reproducir ${track.title}`} onClick={onToggle} className={`${className} pointer-events-auto transition hover:bg-slate-950/80`}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

/* ---------- Stories ---------- */

export const STORY_FILTERS: { value: StoryFilter; label: string; css: string }[] = [
  { value: "original", label: "Original", css: "none" },
  { value: "warm", label: "Cálido", css: "sepia(.25) saturate(1.35) brightness(1.04)" },
  { value: "sunset", label: "Atardecer", css: "sepia(.4) saturate(1.7) hue-rotate(-18deg)" },
  { value: "cine", label: "Cine", css: "contrast(1.22) saturate(.72) brightness(.9)" },
  { value: "bw", label: "B&N", css: "grayscale(1) contrast(1.12)" },
  { value: "vivid", label: "Vibrante", css: "saturate(1.8) contrast(1.08)" },
  { value: "polaroid", label: "Polaroid", css: "sepia(.2) contrast(.93) brightness(1.1) saturate(1.15)" },
  { value: "neon", label: "Noche Neón", css: "saturate(2.1) hue-rotate(255deg) contrast(1.2) brightness(.88)" },
];

export const STORY_LAYOUTS: { value: StoryLayout; label: string; grid: string; cells: string[] }[] = [
  { value: "single", label: "Foto única", grid: "grid-cols-1 grid-rows-1", cells: [""] },
  { value: "collage", label: "2 Verticales (Antes/Después)", grid: "grid-cols-2 grid-rows-1", cells: ["", ""] },
  { value: "rows", label: "2 Horizontales", grid: "grid-cols-1 grid-rows-2", cells: ["", ""] },
  { value: "trio", label: "Trío (1 grande + 2)", grid: "grid-cols-2 grid-rows-3", cells: ["col-span-2 row-span-2", "", ""] },
  { value: "grid", label: "Cuadrícula 2×2", grid: "grid-cols-2 grid-rows-2", cells: ["", "", "", ""] },
];

export const STICKER_POSITION: Record<StickerPosition, string> = {
  top: "items-start",
  middle: "items-center",
  bottom: "items-end pb-28",
};

type StoryArt = Pick<CommunityStory, "image" | "caption" | "layout" | "secondImage" | "moreImages" | "filter">;

/** Photo, collage or text card, with the chosen filter. */
export function StoryMedia({ story, className = "", labels = false }: { story: StoryArt; className?: string; labels?: boolean }) {
  const layout = STORY_LAYOUTS.find((item) => item.value === (story.layout ?? "single"))!;
  const style = { filter: STORY_FILTERS.find((item) => item.value === story.filter)?.css ?? "none" };

  if (layout.value === "single" && !story.image) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-rose-500 to-violet-600 p-3 text-center font-extrabold text-white ${className}`}>
        <span className="line-clamp-6 break-words">{story.caption}</span>
      </div>
    );
  }
  const photos = [story.image, story.secondImage ?? "", ...(story.moreImages ?? [])];
  return (
    <div className={`relative overflow-hidden ${story.filter === "polaroid" ? "border-[6px] border-b-[22px] border-white" : ""} ${className}`}>
      <div className={`absolute inset-0 grid gap-0.5 bg-white ${layout.grid}`}>
        {layout.cells.map((cell, position) => (
          <div key={position} className={`relative min-h-0 min-w-0 overflow-hidden ${cell}`}>
            <Photo src={photos[position] ?? ""} alt={position ? `Foto ${position + 1}` : story.caption} style={style} className="absolute inset-0 h-full w-full" />
            {labels && layout.value === "collage" ? (
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-900">{position ? "Después" : "Antes"}</span>
            ) : null}
          </div>
        ))}
      </div>
      {story.filter === "neon" ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-fuchsia-500/45 via-transparent to-cyan-400/45 mix-blend-screen" />
      ) : null}
    </div>
  );
}

export function LocationSticker({ place }: { place: string }) {
  return (
    <span className="inline-flex max-w-full -rotate-2 items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-lg">
      <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" /> <span className="truncate">{place}</span>
    </span>
  );
}

/* ---------- Reactions ---------- */

export const REACTIONS: Record<ReactionType, { label: string; color: string; background: string }> = {
  love: { label: "Me encanta", color: "#F43F5E", background: "#F43F5E" },
  paw: { label: "¡Huellita!", color: "#8B5CF6", background: "linear-gradient(135deg, #F43F5E, #8B5CF6)" },
  joy: { label: "¡Qué alegría!", color: "#F59E0B", background: "#F59E0B" },
  care: { label: "¡Cuentas conmigo!", color: "#10B981", background: "#10B981" },
};

const GLYPHS = { paw: PawFindsReactionIcon, joy: TreatReactionIcon, care: CareReactionIcon };

export const REACTION_TYPES = Object.keys(REACTIONS) as ReactionType[];

/** Outline icon that fills with its color once the reaction is active. */
export function ReactionGlyph({ type, active = false, className = "h-4 w-4" }: { type: ReactionType; active?: boolean; className?: string }) {
  if (type === "love") {
    return (
      <Heart
        key={String(active)}
        className={`${className} ${active ? "pf-pop" : ""}`}
        fill={active ? "currentColor" : "none"}
        {...(active ? { style: { color: REACTIONS.love.color } } : {})}
      />
    );
  }
  const Icon = GLYPHS[type];
  return <Icon key={String(active)} variant={active ? "gradient" : "outline"} className={`${className} ${active ? "pf-hop" : ""}`} />;
}

export function ReactionBadge({ type, className = "h-5 w-5" }: { type: ReactionType; className?: string }) {
  const Icon = type === "love" ? null : GLYPHS[type];
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full text-white ${className}`} style={{ background: REACTIONS[type].background }}>
      {Icon ? <Icon variant="white" className={type === "care" ? "h-full w-full" : "h-[68%] w-[68%]"} /> : <Heart className="h-[60%] w-[60%]" fill="currentColor" />}
    </span>
  );
}

/* ---------- People ---------- */

export function VerifiedSeal() {
  return (
    <span tabIndex={0} aria-label="Cuenta verificada" data-tip="Cuenta Verificada · Identidad validada por PawFinds" className="pf-tip inline-flex cursor-pointer rounded-full align-middle">
      <BadgeCheck className="h-4 w-4 text-violet-500" />
    </span>
  );
}

export function RelationButton({ member, quiet = false }: { member: CommunityMember; quiet?: boolean }) {
  const base = "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95";

  if (member.relation === "friend") {
    return (
      <span className={`${base} bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300`}>
        <UserCheck className="h-3.5 w-3.5" /> En tu Manada
      </span>
    );
  }
  if (member.relation === "pending_outgoing") {
    return (
      <button type="button" aria-label="Cancelar solicitud pendiente" onClick={() => attempt(() => setRelation(member.id, "suggested"), quiet ? undefined : "Solicitud cancelada")} className={`group/pending ${base} border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-white/10 dark:text-slate-400`}>
        <Clock className="h-3.5 w-3.5" />
        <span className="group-hover/pending:hidden">Pendiente</span>
        <span className="hidden group-hover/pending:inline">Cancelar</span>
      </button>
    );
  }
  const incoming = member.relation === "pending_incoming";
  return (
    <button
      type="button"
      onClick={() => attempt(
        () => setRelation(member.id, incoming ? "friend" : "pending_outgoing"),
        quiet ? undefined : incoming ? `${member.name} ya está en tu Manada` : `Solicitud enviada a ${member.name}`,
      )}
      className={`${base} border border-violet-200 text-violet-700 hover:-translate-y-0.5 hover:bg-violet-50 dark:border-violet-300/25 dark:text-violet-200 dark:hover:bg-violet-500/15`}
    >
      <UserPlus className="h-3.5 w-3.5" /> {incoming ? "Aceptar" : "Agregar amigo"}
    </button>
  );
}

export function MessageButton({ friendId }: { friendId: string }) {
  const navigate = useNavigate();
  const open = () => {
    try {
      window.sessionStorage.setItem(MESSAGE_TARGET_KEY, friendId);
    } catch (error) {
      console.error("No se pudo preparar la conversación.", error);
      notify("No se pudo abrir la conversación.", "error");
      return;
    }
    void navigate({ to: "/messages" });
  };
  return (
    <button type="button" onClick={open} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:-translate-y-0.5 hover:border-violet-400 hover:text-violet-600 active:scale-95 dark:border-white/10 dark:text-slate-300">
      <MessageCircle className="h-3.5 w-3.5" /> Mensaje
    </button>
  );
}

export interface Profile {
  /** Public profile id; empty when there is no profile to open. */
  userId: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  badge: string;
  member: CommunityMember | undefined;
  self: boolean;
}

/** Lets a full-screen viewer close itself before a profile opens. */
export const ProfileNavigateContext = createContext<(() => void) | undefined>(undefined);

function ProfileCard({ profile }: { profile: Profile }) {
  const { member } = profile;
  const leave = useContext(ProfileNavigateContext);
  return (
    <>
      <div className="flex items-center gap-3">
        {profile.userId ? (
          <Link to="/community/profile/$userId" params={{ userId: profile.userId }} onClick={leave} className={`shrink-0 ${AVATAR_FLOAT}`}>
            <Avatar src={profile.avatar} name={profile.name} className="h-14 w-14" />
          </Link>
        ) : <Avatar src={profile.avatar} name={profile.name} className="h-14 w-14" />}
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">
            {profile.userId ? (
              <Link to="/community/profile/$userId" params={{ userId: profile.userId }} onClick={leave} className={`truncate ${NAME_LINK}`}>{profile.name}</Link>
            ) : <span className="truncate">{profile.name}</span>}
            {profile.verified ? <VerifiedSeal /> : null}
          </p>
          <p className="truncate text-xs text-slate-400">@{profile.handle}</p>
          <p className="truncate text-[11px] font-semibold text-violet-600 dark:text-violet-300">{profile.badge}</p>
        </div>
      </div>
      {member ? (
        <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-2"><Dog className="h-3.5 w-3.5 text-violet-500" /> {member.petName} · {member.petBreed}</li>
          <li className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-rose-500" /> {member.neighborhood}</li>
          <li className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-emerald-500" /> {member.mutualFriends} {member.mutualFriends === 1 ? "amigo" : "amigos"} en común</li>
        </ul>
      ) : null}
      {member ? (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
          <RelationButton member={member} />
          <MessageButton friendId={member.id} />
        </div>
      ) : null}
      {profile.userId ? (
        <Link to="/community/profile/$userId" params={{ userId: profile.userId }} onClick={leave} className={`mt-3 flex items-center justify-center rounded-full py-2 text-xs font-bold text-white ${BRAND_GRADIENT}`}>
          Ver perfil
        </Link>
      ) : null}
      {profile.self ? (
        <Link to="/pets" className="mt-3 flex items-center justify-center gap-1.5 rounded-full border border-violet-200 py-2 text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-300/25 dark:text-violet-200 dark:hover:bg-violet-500/15">
          <Dog className="h-3.5 w-3.5" /> Ver mis mascotas
        </Link>
      ) : null}
    </>
  );
}

const CARD_WIDTH = 288;
const CARD_HEIGHT = 300;

/** Name or avatar that reveals a mini profile; the card stays open while hovered. */
export function ProfileHover({ profile, className = "", onOpenChange, children }: { profile: Profile; className?: string; onOpenChange?: (open: boolean) => void; children: ReactNode }) {
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const navigate = useNavigate();
  const leave = useContext(ProfileNavigateContext);
  const open = position !== null;
  const openChangeRef = useRef(onOpenChange);
  openChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return undefined;
    openChangeRef.current?.(true);
    return () => openChangeRef.current?.(false);
  }, [open]);

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - CARD_WIDTH - 8));
    setPosition(rect.bottom + CARD_HEIGHT > window.innerHeight
      ? { left, bottom: window.innerHeight - rect.top + 8 }
      : { left, top: rect.bottom + 8 });
  };
  const schedule = (open: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => (open ? show() : setPosition(null)), delay);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!position) return undefined;
    const close = () => setPosition(null);
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!cardRef.current?.contains(target) && !triggerRef.current?.contains(target)) close();
    };
    // Capture phase, so Escape closes only the card and not the modal or story behind it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [position]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={position !== null}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") schedule(true, 300); }}
        onPointerLeave={(event) => { if (event.pointerType !== "touch") schedule(false, 220); }}
        onClick={(event) => {
          window.clearTimeout(timer.current);
          if (profile.userId) {
            setPosition(null);
            leave?.();
            void navigate({ to: "/community/profile/$userId", params: { userId: profile.userId } });
            return;
          }
          show();
          if (event.detail === 0) window.setTimeout(() => cardRef.current?.focus(), 0);
        }}
        className={`text-left ${className}`}
      >
        {children}
      </button>
      {position ? createPortal(
        <div
          ref={cardRef}
          tabIndex={-1}
          role="dialog"
          aria-label={`Perfil de ${profile.name}`}
          style={position}
          onPointerEnter={() => window.clearTimeout(timer.current)}
          onPointerLeave={(event) => { if (event.pointerType !== "touch") schedule(false, 220); }}
          className="pf-rise fixed z-[1400] w-72 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xl outline-none dark:border-white/10 dark:bg-slate-900"
        >
          <ProfileCard profile={profile} />
        </div>,
        document.body,
      ) : null}
    </>
  );
}

/** Floating avatar that previews the person on hover and opens their profile on click. */
export function AvatarHover({ profile, size = "h-10 w-10", className = "", ringed = false, onOpenChange }: {
  profile: Profile;
  size?: string;
  className?: string;
  /** White separator for overlapping avatars. */
  ringed?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <ProfileHover profile={profile} {...(onOpenChange ? { onOpenChange } : {})} className={`inline-flex shrink-0 ${AVATAR_FLOAT} ${ringed ? "[&:hover>*]:ring-transparent" : ""} ${className}`}>
      <Avatar src={profile.avatar} name={profile.name} className={`${size} ${ringed ? "ring-2 ring-white dark:ring-slate-900" : ""}`} />
    </ProfileHover>
  );
}

/* ---------- Uploads ---------- */

const MAX_RAW_BYTES = 1.5 * 1024 * 1024;

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });

/** Turns an upload into a data URL small enough for localStorage. */
export async function readMedia(file: File): Promise<{ type: "image" | "video" | "gif"; url: string }> {
  const isVideo = file.type.startsWith("video/");
  if (isVideo || file.type === "image/gif") {
    if (file.size > MAX_RAW_BYTES) throw new Error("En esta demo los videos y GIF deben pesar menos de 1,5 MB.");
    return { type: isVideo ? "video" : "gif", url: await readDataUrl(file) };
  }
  if (!file.type.startsWith("image/")) throw new Error("Elige una foto o un video.");

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar la imagen.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { type: "image", url: canvas.toDataURL("image/jpeg", 0.8) };
}
