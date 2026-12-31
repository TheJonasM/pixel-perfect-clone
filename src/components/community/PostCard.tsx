import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import {
  Bookmark, CalendarDays, Check, Flag, Heart, ImagePlay, ImagePlus, Link2, MapPin, MessageCircle, MoreHorizontal,
  PawPrint, Pause, Play, Send, Smile, Users, Volume2, VolumeX, X,
} from "lucide-react";
import { playReactionSound } from "@/lib/communitySounds";
import {
  addComment, ME_ID, reactToPost, reportPost, timeLabel, toggleJoinPlaydate, toggleSaved, votePoll,
} from "@/services/communityService";
import type { CommunityMember, CommunityPost, ReactionType } from "@/types/community";
import {
  attempt, Avatar, BRAND_GRADIENT, copyLink, GifMedia, GifPicker, MusicPill, notify, Photo, ProfileHover, REACTION_TYPES,
  ReactionBadge, ReactionGlyph, REACTIONS, readMedia, RelationButton, useDismiss, useMe, VerifiedSeal, type Profile,
} from "./shared";
import { BackButton } from "./CommunityModal";
import { ShareIcon } from "./icons";
import { PollView } from "./PollView";
import { ReactionsModal } from "./ReactionsModal";
import { TranslatableText } from "./TranslatableText";

const actionClass = "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition";
const idleClass = "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]";
const popoverClass = "pf-rise absolute z-30 rounded-2xl border border-slate-200/90 bg-white shadow-xl dark:border-white/10 dark:bg-slate-800";

const EMOJIS = ["😀", "😂", "🥰", "😍", "😊", "🥹", "😢", "😮", "👏", "🙌", "🙏", "💪", "❤️", "🔥", "✨", "🎉", "🐶", "🐾"];

const postUrl = (id: string) => `${window.location.origin}/community?post=${encodeURIComponent(id)}`;

function profileFor(name: string, avatar: string, members: CommunityMember[], me: ReturnType<typeof useMe>): Profile {
  if (name === me.name) return { ...me, badge: "Tu perfil", member: undefined, self: true };
  const member = members.find((item) => item.name === name);
  if (member) return { name, handle: member.handle, avatar: member.avatar, verified: member.verified, badge: member.badge, member, self: false };
  return { name, handle: name.toLowerCase().replace(/\s+/g, "."), avatar, verified: false, badge: "Vecino", member: undefined, self: false };
}

function VideoPlayer({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="grid aspect-video place-items-center rounded-2xl bg-gradient-to-br from-rose-200 to-violet-300 text-center text-sm font-semibold text-violet-900 dark:from-rose-500/30 dark:to-violet-600/40 dark:text-white">
        <span className="flex flex-col items-center gap-2"><PawPrint className="h-9 w-9" /> El video no está disponible</span>
      </div>
    );
  }

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch((error: unknown) => {
        console.error("No se pudo reproducir el video.", error);
        setFailed(true);
      });
    } else {
      video.pause();
    }
  };
  const control = "grid h-9 w-9 place-items-center rounded-full bg-slate-950/65 text-white backdrop-blur transition hover:bg-slate-950/80";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-950">
      <video
        ref={ref}
        src={src}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        className="max-h-[28rem] min-h-48 w-full object-contain"
      />
      <div className="absolute bottom-3 right-3 flex gap-2">
        <button type="button" aria-label={playing ? "Pausar video" : "Reproducir video"} data-tip={playing ? "Pausar" : "Reproducir"} onClick={toggle} className={`pf-tip pf-tip-top ${control}`}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button type="button" aria-label={muted ? "Activar sonido" : "Silenciar"} data-tip={muted ? "Sonido" : "Silenciar"} onClick={() => setMuted((value) => !value)} className={`pf-tip pf-tip-top pf-tip-end ${control}`}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function Lightbox({ src, author, caption, onClose }: { src: string; author: string; caption: string; onClose: () => void }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Foto de ${author}`} className="fixed inset-0 z-[1300] flex flex-col bg-slate-950/95 text-white outline-none backdrop-blur-md">
      <header className="flex shrink-0 items-center gap-3 p-4">
        <BackButton dark onClick={onClose} />
        <p className="min-w-0 truncate text-sm font-bold">{author}</p>
      </header>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <img src={src} alt={caption || `Foto de ${author}`} className="max-h-full max-w-full rounded-2xl object-contain" />
      </div>
      <footer className="shrink-0 p-4">
        <p className="mx-auto line-clamp-3 max-w-2xl text-center text-sm text-white/70">{caption}</p>
      </footer>
    </div>,
    document.body,
  );
}

const DOUBLE_TAP_MS = 260;

/** One tap opens the viewer; two taps send "Me encanta". */
function PostImage({ post }: { post: CommunityPost }) {
  const [viewing, setViewing] = useState(false);
  const [burst, setBurst] = useState(0);
  const tapTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(tapTimer.current), []);
  useEffect(() => {
    if (!burst) return undefined;
    const timer = window.setTimeout(() => setBurst(0), 900);
    return () => window.clearTimeout(timer);
  }, [burst]);

  const tap = (event: MouseEvent) => {
    if (event.detail === 0) return setViewing(true);
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = 0;
      setBurst((value) => value + 1);
      if (post.userReaction !== "love" && attempt(() => reactToPost(post.id, "love"))) playReactionSound("love");
      return undefined;
    }
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = 0;
      setViewing(true);
    }, DOUBLE_TAP_MS);
    return undefined;
  };

  return (
    <>
      <button type="button" aria-label="Ver foto completa" onClick={tap} className="group relative block w-full touch-manipulation select-none overflow-hidden rounded-2xl">
        <Photo src={post.mediaUrl!} alt={post.petTag?.name ?? "Publicación"} className="max-h-[32rem] min-h-56 w-full transition duration-500 group-hover:scale-[1.02] motion-reduce:transform-none" />
        {burst ? (
          <span key={burst} aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            <Heart className="pf-burst h-28 w-28 fill-[#F43F5E] text-white drop-shadow-2xl" />
          </span>
        ) : null}
      </button>
      {viewing ? <Lightbox src={post.mediaUrl!} author={post.authorName} caption={post.text} onClose={() => setViewing(false)} /> : null}
    </>
  );
}

/** Hover (or tap) reveals the four PawFinds reactions; a click toggles the current one. */
function ReactionControl({ post }: { post: CommunityPost }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const pointer = useRef("mouse");
  useDismiss(open, () => setOpen(false), ref);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const schedule = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), delay);
  };
  const react = (type: ReactionType) => {
    window.clearTimeout(timer.current);
    if (attempt(() => reactToPost(post.id, type)) && post.userReaction !== type) playReactionSound(type);
    setOpen(false);
  };
  const current = post.userReaction ? REACTIONS[post.userReaction] : null;

  return (
    <div
      ref={ref}
      className="relative"
      onPointerEnter={(event) => { if (event.pointerType !== "touch") schedule(true, 150); }}
      onPointerLeave={(event) => { if (event.pointerType !== "touch") schedule(false, 300); }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={current ? `Tu reacción: ${current.label}` : "Reaccionar"}
        data-tip="Reaccionar"
        onPointerDown={(event) => { pointer.current = event.pointerType; }}
        onClick={(event) => {
          // Keyboard and touch open the tray; a mouse click reacts directly.
          if (event.detail === 0 || pointer.current === "touch") return setOpen((value) => !value);
          return react(post.userReaction ?? "love");
        }}
        className={`pf-tip ${actionClass} ${current ? "bg-slate-100 dark:bg-white/[0.07]" : idleClass}`}
        {...(current ? { style: { color: current.color } } : {})}
      >
        <ReactionGlyph key={post.userReaction ?? "none"} type={post.userReaction ?? "love"} active={Boolean(current)} />
        {current?.label ?? "Reaccionar"}
      </button>
      {open ? (
        <div className="absolute bottom-full left-0 z-30 pb-2">
          <div role="group" aria-label="Elegir reacción" className="pf-rise flex gap-2 rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-800">
            {REACTION_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-label={REACTIONS[type].label}
                aria-pressed={post.userReaction === type}
                onClick={() => react(type)}
                className={`group/reaction pf-bounce relative rounded-full ${post.userReaction === type ? "ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-800" : ""}`}
              >
                <span aria-hidden="true" className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-opacity group-hover/reaction:opacity-100 group-focus-visible/reaction:opacity-100 dark:bg-white dark:text-slate-900">
                  {REACTIONS[type].label}
                </span>
                <ReactionBadge type={type} className="h-9 w-9" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ReactionSummary({ post, members }: { post: CommunityPost; members: CommunityMember[] }) {
  const [open, setOpen] = useState(false);
  const total = REACTION_TYPES.reduce((sum, type) => sum + post.reactions[type], 0);
  const top = REACTION_TYPES.filter((type) => post.reactions[type] > 0)
    .sort((a, b) => post.reactions[b] - post.reactions[a])
    .slice(0, 3);
  if (!total) return <span className="text-xs text-slate-400">Sé la primera reacción</span>;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${total} reacciones: ${top.map((type) => REACTIONS[type].label).join(", ")}. Ver quién reaccionó`}
        data-tip="Ver quién reaccionó"
        onClick={() => setOpen(true)}
        className="pf-tip pf-tip-top -ml-2 flex items-center gap-2 rounded-full px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:text-slate-400 dark:hover:bg-white/[0.06]"
      >
        <span className="flex -space-x-1">
          {top.map((type) => <ReactionBadge key={type} type={type} className="h-5 w-5 ring-2 ring-white dark:ring-slate-900" />)}
        </span>
        {total}
      </button>
      {open ? <ReactionsModal post={post} members={members} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function PostMenu({ post }: { post: CommunityPost }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const item = "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-60 dark:text-slate-200 dark:hover:bg-white/[0.07]";

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" aria-label="Más opciones" data-tip="Más opciones" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={`grid h-8 w-8 place-items-center rounded-full ${open ? "" : "pf-tip pf-tip-end"} ${idleClass}`}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div className={`${popoverClass} right-0 top-full mt-1 w-52 p-1.5`}>
          <button type="button" className={item} onClick={run(() => void copyLink(postUrl(post.id), "Enlace copiado"))}>
            <Link2 className="h-4 w-4 text-violet-500" /> Copiar enlace
          </button>
          <button type="button" className={item} onClick={run(() => attempt(() => toggleSaved(post.id), post.saved ? "Quitado de guardados" : "Publicación guardada"))}>
            <Bookmark className={`h-4 w-4 text-violet-500 ${post.saved ? "fill-current" : ""}`} /> {post.saved ? "Quitar de guardados" : "Guardar"}
          </button>
          <button type="button" disabled={post.reported} className={item} onClick={run(() => attempt(() => reportPost(post.id), "Reporte guardado en este dispositivo (demo)"))}>
            <Flag className="h-4 w-4 text-rose-500" /> {post.reported ? "Publicación reportada" : "Reportar publicación"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Playdate({ post }: { post: CommunityPost }) {
  const me = useMe();
  const playdate = post.playdate!;
  const shown = [...(playdate.joined ? [{ name: me.name, avatar: me.avatar }] : []), ...(playdate.attendees ?? [])].slice(0, 4);
  const rest = playdate.attendeesCount - shown.length;

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 transition hover:border-emerald-400 dark:border-emerald-300/20 dark:bg-emerald-400/[0.07]">
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white"><MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" /> {playdate.place}</p>
        <p className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><CalendarDays className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" /> {playdate.dateLabel}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {shown.map((person) => (
              <Avatar key={person.name} src={person.avatar} name={person.name} className="h-8 w-8 ring-2 ring-white dark:ring-slate-900" />
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {rest > 0 ? `+${rest} · ` : ""}{playdate.attendeesCount} {playdate.attendeesCount === 1 ? "asistente" : "asistentes"}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={playdate.joined}
          onClick={() => attempt(() => toggleJoinPlaydate(post.id), playdate.joined ? "Saliste del paseo" : "¡Te esperamos en el paseo!")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5 ${playdate.joined ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-emerald-500 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-400/10"}`}
        >
          {playdate.joined ? <Check className="h-3.5 w-3.5" /> : <PawPrint className="h-3.5 w-3.5" />}
          {playdate.joined ? "Vas al paseo" : "Me apunto"}
        </button>
      </div>
    </div>
  );
}

function Comments({ post, members }: { post: CommunityPost; members: CommunityMember[] }) {
  const me = useMe();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState("");
  const [panel, setPanel] = useState<"gif" | "emoji" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const publish = (content: { text?: string; imageUrl?: string; gifUrl?: string }) =>
    attempt(() => addComment(post.id, { authorName: me.name, authorAvatar: me.avatar, ...content }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message && !photo) return;
    if (publish({ ...(message ? { text: message } : {}), ...(photo ? { imageUrl: photo } : {}) })) {
      setText("");
      setPhoto("");
      setPanel(null);
    }
  };
  const attach = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const media = await readMedia(file);
      if (media.type === "video") throw new Error("Los comentarios admiten solo fotos.");
      setPhoto(media.url);
    } catch (error) {
      console.error("No se pudo adjuntar la foto al comentario.", error);
      notify(error instanceof Error ? error.message : "No se pudo leer el archivo.", "error");
    }
  };
  const insert = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? start;
    const next = text.slice(0, start) + emoji + text.slice(end);
    if (next.length > 300) return;
    setText(next);
    window.requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };
  const toggle = (next: "gif" | "emoji") => setPanel((current) => (current === next ? null : next));
  const tool = (active: boolean) => `grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full transition hover:scale-110 ${active ? "bg-violet-600 text-white" : idleClass}`;

  return (
    <div className="space-y-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
      {post.comments.length ? (
        <ul className="space-y-3">
          {post.comments.map((comment) => {
            const profile = profileFor(comment.authorName, comment.authorAvatar, members, me);
            return (
              <li key={comment.id} className="flex items-start gap-2.5">
                <ProfileHover profile={profile} className="shrink-0 rounded-full">
                  <Avatar src={comment.authorAvatar} name={comment.authorName} className="h-8 w-8" />
                </ProfileHover>
                <div className="min-w-0">
                  <div className="rounded-2xl bg-slate-100/80 px-3 py-2 transition-colors hover:bg-slate-100 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]">
                    <ProfileHover profile={profile} className="text-xs font-bold text-slate-900 hover:underline dark:text-white">{comment.authorName}</ProfileHover>
                    {comment.text ? <TranslatableText text={comment.text} translation={comment.translation} className="break-words text-sm text-slate-700 dark:text-slate-200" /> : null}
                    {comment.imageUrl ? <img src={comment.imageUrl} alt={`Foto de ${comment.authorName}`} className="mt-1 max-h-52 max-w-full rounded-xl object-cover" /> : null}
                    {comment.gifUrl ? <GifMedia value={comment.gifUrl} className="mt-1 h-32 w-44 max-w-full" /> : null}
                  </div>
                  <p className="mt-0.5 px-3 text-[11px] text-slate-400">{timeLabel(comment)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-slate-400">Sé la primera persona en comentar.</p>
      )}

      {photo ? (
        <div className="relative w-fit">
          <img src={photo} alt="Foto adjunta" className="h-20 w-20 rounded-xl object-cover" />
          <button type="button" aria-label="Quitar foto" onClick={() => setPhoto("")} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-white dark:bg-slate-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <form onSubmit={submit} className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-0.5 rounded-full border border-slate-200/95 bg-slate-50/85 pl-4 pr-1 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/25 dark:border-white/12 dark:bg-white/[0.04]">
          <input
            ref={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={300}
            aria-label="Escribir un comentario"
            placeholder="Escribe un comentario…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <label aria-label="Subir foto" data-tip="Subir foto" className={`pf-tip pf-tip-top focus-within:ring-2 focus-within:ring-violet-500/40 ${tool(false)}`}>
            <ImagePlus className="h-4 w-4" />
            <input type="file" accept="image/*" onChange={(event) => void attach(event)} className="sr-only" />
          </label>
          <button type="button" aria-label="Insertar emoticón" data-tip="Emoticones" aria-expanded={panel === "emoji"} onClick={() => toggle("emoji")} className={`pf-tip pf-tip-top ${tool(panel === "emoji")}`}>
            <Smile className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Responder con GIF" data-tip="GIF" aria-expanded={panel === "gif"} onClick={() => toggle("gif")} className={`pf-tip pf-tip-top ${tool(panel === "gif")}`}>
            <ImagePlay className="h-4 w-4" />
          </button>
        </div>
        <button type="submit" aria-label="Publicar comentario" data-tip="Publicar" disabled={!text.trim() && !photo} className={`pf-tip pf-tip-top pf-tip-end grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition enabled:hover:scale-110 disabled:opacity-40 ${BRAND_GRADIENT}`}>
          <Send className="h-4 w-4" />
        </button>
      </form>

      {panel === "emoji" ? (
        <div role="group" aria-label="Emoticones" className="pf-rise grid w-fit grid-cols-6 gap-1 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-lg sm:grid-cols-9 dark:border-white/10 dark:bg-slate-800">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`Insertar ${emoji}`} onClick={() => insert(emoji)} className="grid h-8 w-8 place-items-center rounded-lg text-lg transition hover:scale-125 hover:bg-slate-100 dark:hover:bg-white/10">
              {emoji}
            </button>
          ))}
        </div>
      ) : null}
      {panel === "gif" ? <GifPicker onSelect={(id) => { if (publish({ gifUrl: id })) setPanel(null); }} /> : null}
    </div>
  );
}

/** `member` is the author when they are a neighbor; absent for own and official posts. */
export function PostCard({ post, member, members }: { post: CommunityPost; member: CommunityMember | undefined; members: CommunityMember[] }) {
  const me = useMe();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const self = post.authorId === ME_ID;
  const profile: Profile = self
    ? { ...me, badge: post.authorBadge, member: undefined, self: true }
    : member
      ? { name: member.name, handle: member.handle, avatar: member.avatar, verified: member.verified, badge: member.badge, member, self: false }
      : { name: post.authorName, handle: post.authorHandle, avatar: post.authorAvatar, verified: true, badge: post.authorBadge, member: undefined, self: false };

  return (
    // Popovers must be able to leave the card and sit above its neighbors.
    <article id={post.id} className="pf-bento-panel scroll-mt-20 space-y-4 overflow-visible p-4 has-[[aria-expanded=true]]:z-20 sm:p-5">
      <header className="flex items-start gap-3">
        <ProfileHover profile={profile} className="shrink-0 rounded-full transition hover:scale-105">
          <Avatar src={post.authorAvatar} name={post.authorName} className="h-11 w-11" />
        </ProfileHover>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <ProfileHover profile={profile} className="text-sm font-bold text-slate-900 hover:underline dark:text-white">{post.authorName}</ProfileHover>
            {profile.verified ? <VerifiedSeal /> : null}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">{post.authorBadge}</span>
          </p>
          <p className="text-xs text-slate-400">@{post.authorHandle} · {timeLabel(post)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {post.petTag ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200/80 py-0.5 pl-0.5 pr-2.5 text-[11px] font-semibold text-violet-700 dark:border-violet-300/20 dark:text-violet-200">
                <Avatar src={post.petTag.avatar} name={post.petTag.name} className="h-5 w-5" />
                {post.petTag.name}{post.petTag.breed ? ` · ${post.petTag.breed}` : ""}
              </span>
            ) : null}
            {post.audience === "friends" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <Users className="h-3 w-3" /> Solo amigos
              </span>
            ) : null}
          </div>
        </div>
        {member ? <RelationButton member={member} /> : null}
        <PostMenu post={post} />
      </header>

      {post.reunionBadge ? (
        <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
          <Check className="h-3.5 w-3.5" /> {post.reunionBadge}
        </p>
      ) : null}
      {post.text ? <TranslatableText text={post.text} translation={post.translation} className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200" /> : null}

      {post.mediaUrl && post.mediaType === "image" ? <PostImage post={post} /> : null}
      {post.mediaUrl && post.mediaType === "video" ? <VideoPlayer src={post.mediaUrl} /> : null}
      {post.mediaUrl && post.mediaType === "gif" ? <GifMedia value={post.mediaUrl} className="h-72 w-full" /> : null}
      {post.musicTrack ? <MusicPill track={post.musicTrack} /> : null}
      {post.poll ? <PollView poll={post.poll} onVote={(optionId) => attempt(() => votePoll(post.id, optionId))} /> : null}
      {post.playdate ? <Playdate post={post} /> : null}

      <div className="flex items-center justify-between gap-3">
        <ReactionSummary post={post} members={members} />
        {post.comments.length ? (
          <button type="button" onClick={() => setCommentsOpen((value) => !value)} className="text-xs font-semibold text-slate-500 hover:underline dark:text-slate-400">
            {post.comments.length} {post.comments.length === 1 ? "comentario" : "comentarios"}
          </button>
        ) : null}
      </div>

      <footer className="flex flex-wrap items-center gap-1 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <ReactionControl post={post} />
        <button type="button" aria-label="Comentar" data-tip="Comentar" aria-expanded={commentsOpen} onClick={() => setCommentsOpen((value) => !value)} className={`pf-tip pf-tip-top ${actionClass} ${idleClass}`}>
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Comentar</span>
        </button>
        <span className="flex-1" />
        <button
          type="button"
          aria-pressed={post.saved}
          aria-label={post.saved ? "Quitar de guardados" : "Guardar"}
          data-tip={post.saved ? "Quitar de guardados" : "Guardar"}
          onClick={() => attempt(() => toggleSaved(post.id), post.saved ? "Quitado de guardados" : "Publicación guardada")}
          className={`pf-tip pf-tip-top ${actionClass} ${post.saved ? "text-violet-600 dark:text-violet-300" : idleClass}`}
        >
          <Bookmark className={`h-4 w-4 ${post.saved ? "fill-current" : ""}`} />
          <span className="hidden sm:inline">{post.saved ? "Guardado" : "Guardar"}</span>
        </button>
        <button type="button" aria-label="Compartir" data-tip="Compartir" onClick={() => void copyLink(postUrl(post.id), "Enlace copiado")} className={`pf-tip pf-tip-top pf-tip-end ${actionClass} ${idleClass}`}>
          <ShareIcon />
          <span className="hidden sm:inline">Compartir</span>
        </button>
      </footer>

      {commentsOpen ? <Comments post={post} members={members} /> : null}
    </article>
  );
}
