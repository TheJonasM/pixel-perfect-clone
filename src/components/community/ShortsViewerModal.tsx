import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Bookmark, Captions, CaptionsOff, ChevronDown, ChevronUp, Eye, EyeOff, Flag, MessageCircle, MoreHorizontal, Play,
  Sparkles, ThumbsDown, Volume2, VolumeX, X,
} from "lucide-react";
import {
  addShortComment, addShortShare, addShortView, reactToShort, reactToShortComment, reportShort, setShortHidden,
  togglePinShortComment, toggleSavedShort,
} from "@/services/communityService";
import type { CommunityMember, CommunityShort } from "@/types/community";
import { Comments, type CommentActions } from "./Comments";
import { BackButton } from "./CommunityModal";
import { ShareIcon } from "./icons";
import { ReactionPicker } from "./ReactionPicker";
import { ShareMenu } from "./ShareMenu";
import { attempt, AvatarHover, authorProfile, NAME_LINK, NAME_LINK_ON_DARK, notify, ProfileHover, ProfileNavigateContext, REACTION_TYPES, useDismiss, useMe, VerifiedSeal } from "./shared";
import { activeCue, formatTime, pauseOtherVideos, playSafely, prefersReducedMotion, useModalLayer } from "./videoStore";

const SPEEDS = [1, 1.5, 2];
const REPORT_REASONS = ["Contenido engañoso", "Maltrato animal", "Spam o publicidad"];
const SHORT_COMMENTS: CommentActions = { add: addShortComment, react: reactToShortComment, pin: togglePinShortComment };
const chipClass = "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full bg-white/10 px-2.5 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-40";
const circleClass = "grid h-11 w-11 place-items-center rounded-full bg-slate-950/60 text-white ring-1 ring-white/20 transition hover:bg-slate-950/85";
/** Views count once per visit to the app. */
const viewed = new Set<string>();

function Action({ label, count, active = false, onClick, children }: {
  label: string;
  count?: ReactNode;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={onClick} className="flex flex-col items-center gap-1 text-[11px] font-bold text-white">
      <span className={`${circleClass} ${active ? "bg-violet-600!" : ""}`}>{children}</span>
      {count}
    </button>
  );
}

export function ShortsViewerModal({ shorts, members, startId, onClose }: {
  /** Visible Shorts in browsing order. */
  shorts: CommunityShort[];
  members: CommunityMember[];
  startId: string;
  onClose: () => void;
}) {
  const me = useMe();
  const isTop = useModalLayer();
  const dialogRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wheelAt = useRef(0);
  const touchY = useRef<number | null>(null);
  const [activeId, setActiveId] = useState(startId);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [clean, setClean] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hiddenId, setHiddenId] = useState("");
  useDismiss(menuOpen, () => setMenuOpen(false), menuRef);

  const found = shorts.findIndex((item) => item.id === activeId);
  const index = Math.max(found, 0);
  const short = shorts[index];
  const shortId = short?.id;

  const go = (delta: number) => {
    const next = shorts[index + delta];
    if (next) setActiveId(next.id);
  };
  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) playSafely(video);
    else video.pause();
  };

  useEffect(() => {
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setFailed(false);
    setMenuOpen(false);
    if (shortId && !viewed.has(shortId)) {
      viewed.add(shortId);
      attempt(() => addShortView(shortId));
    }
  }, [shortId]);

  useEffect(() => {
    if (sharing) videoRef.current?.pause();
  }, [sharing]);

  useEffect(() => {
    if (!hiddenId) return undefined;
    const timer = window.setTimeout(() => setHiddenId(""), 6000);
    return () => window.clearTimeout(timer);
  }, [hiddenId]);

  const handleKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || !isTop() || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    const typing = Boolean(target.closest("textarea, [contenteditable], input:not([type=range])"));
    if (event.key === "Escape") {
      // An open popover closes first.
      if (actionsRef.current?.querySelector('[aria-expanded="true"]') || dialogRef.current?.querySelector('[aria-haspopup="dialog"][aria-expanded="true"]')) return;
      if (commentsOpen) setCommentsOpen(false);
      else onClose();
    } else if (typing) {
      return;
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      go(event.key === "ArrowUp" ? -1 : 1);
    } else if (event.key === " ") {
      if (target.closest("button, a")) return;
      toggle();
    } else if (event.key === "m" || event.key === "M") {
      setMuted((value) => !value);
    } else {
      return;
    }
    event.preventDefault();
  };
  const keyRef = useRef(handleKey);
  keyRef.current = handleKey;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => keyRef.current(event);
    document.body.style.overflow = "hidden";
    // Capture phase, so popovers are still open when Escape is evaluated.
    window.addEventListener("keydown", onKey, true);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey, true);
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted, shortId]);

  if (!short) return null;

  const author = authorProfile(short.authorId, members, me);
  const cue = captionsOn ? activeCue(short.captions, time) : undefined;
  const reactionCount = REACTION_TYPES.reduce((sum, type) => sum + short.reactions[type], 0);

  const dismiss = (reason?: string) => {
    const next = shorts[index + 1] ?? shorts[index - 1];
    const done = attempt(() => {
      if (reason) reportShort(short.id, reason);
      setShortHidden(short.id, true);
    }, reason ? "Reporte enviado. No volverás a ver este Short." : undefined);
    if (!done) return;
    setMenuOpen(false);
    if (next) {
      setActiveId(next.id);
      if (!reason) setHiddenId(short.id);
    } else {
      if (!reason) notify("Short oculto. No quedan más Shorts por ver.");
      onClose();
    }
  };

  return createPortal(
    <ProfileNavigateContext.Provider value={onClose}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Short: ${short.title}`} className="fixed inset-0 z-[1300] flex flex-col bg-[#090E1A] text-white outline-none">
        <header className="flex shrink-0 items-center gap-2 p-3">
          <BackButton dark onClick={onClose} />
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5">
            {clean ? null : (
              <>
                <div role="group" aria-label="Velocidad" className="flex rounded-full bg-white/10 p-0.5">
                  {SPEEDS.map((value) => (
                    <button key={value} type="button" aria-pressed={speed === value} onClick={() => { setSpeed(value); if (videoRef.current) videoRef.current.playbackRate = value; }} className={`h-8 rounded-full px-2.5 text-xs font-bold ${speed === value ? "bg-violet-600" : "hover:bg-white/15"}`}>
                      {value}x
                    </button>
                  ))}
                </div>
                <button type="button" aria-label="Subtítulos" aria-pressed={captionsOn && short.captions.length > 0} disabled={!short.captions.length} onClick={() => setCaptionsOn((value) => !value)} className={chipClass}>
                  {captionsOn && short.captions.length ? <Captions className="h-4 w-4" /> : <CaptionsOff className="h-4 w-4" />}
                </button>
                <button type="button" aria-label={muted ? "Activar sonido" : "Silenciar"} onClick={() => setMuted((value) => !value)} className={chipClass}>
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </>
            )}
            <button type="button" aria-label="Pantalla limpia" aria-pressed={clean} onClick={() => setClean((value) => !value)} className={chipClass}>
              {clean ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              <span className="hidden sm:inline">{clean ? "Mostrar" : "Pantalla limpia"}</span>
            </button>
          </div>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </header>
  
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:justify-center">
          <div
            // With comments open, the column hugs the video so both stay together in the center.
            className={`flex min-h-0 min-w-0 flex-1 items-center justify-center gap-4 px-3 pb-3 ${commentsOpen && !clean ? "lg:w-[calc((100dvh-4.5rem)*0.5625+5.5rem)] lg:flex-initial" : ""}`}
            onWheel={(event) => {
              const now = Date.now();
              if (Math.abs(event.deltaY) < 20 || now - wheelAt.current < 600) return;
              wheelAt.current = now;
              go(event.deltaY > 0 ? 1 : -1);
            }}
            onTouchStart={(event) => { touchY.current = event.touches[0]?.clientY ?? null; }}
            onTouchEnd={(event) => {
              const delta = (touchY.current ?? 0) - (event.changedTouches[0]?.clientY ?? 0);
              if (touchY.current !== null && Math.abs(delta) > 70) go(delta > 0 ? 1 : -1);
              touchY.current = null;
            }}
          >
            <div className="relative aspect-[9/16] h-full max-w-full">
              <div className="absolute inset-0 overflow-hidden rounded-3xl bg-slate-950 ring-1 ring-white/10">
                {failed ? (
                  <p className="grid h-full place-items-center p-6 text-center text-sm font-semibold">
                    {short.mediaUrl.startsWith("blob:") ? "Este video solo está disponible durante la sesión en que se subió" : "El video no está disponible"}
                  </p>
                ) : (
                  <video
                    key={short.id}
                    ref={videoRef}
                    data-pf-video
                    src={short.mediaUrl}
                    {...(short.thumbnailUrl ? { poster: short.thumbnailUrl } : {})}
                    loop
                    playsInline
                    onClick={toggle}
                    onLoadedMetadata={(event) => {
                      const video = event.currentTarget;
                      setDuration(Number.isFinite(video.duration) ? video.duration : short.durationSec);
                      video.playbackRate = speed;
                      video.muted = muted;
                      if (!prefersReducedMotion()) playSafely(video);
                    }}
                    onPlay={(event) => { setPlaying(true); pauseOtherVideos(event.currentTarget); }}
                    onPause={() => setPlaying(false)}
                    onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
                    onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                    onError={() => setFailed(true)}
                    // Demo clips are landscape, so they are center-cropped; uploads are shown whole.
                    className={`h-full w-full ${short.mediaUrl.startsWith("/RASTRO") ? "object-cover" : "object-contain"}`}
                  />
                )}
              </div>
  
              {!playing && !failed ? (
                <button type="button" aria-label="Reproducir" onClick={toggle} className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-slate-950/70 ring-2 ring-white/70">
                  <Play className="h-7 w-7 translate-x-0.5 fill-current" />
                </button>
              ) : null}
  
              {cue ? (
                <p className="pointer-events-none absolute inset-x-4 top-[58%] text-center">
                  <span className="rounded-md bg-slate-950/80 box-decoration-clone px-2 py-0.5 text-sm font-semibold">{cue}</span>
                </p>
              ) : null}
  
              {clean ? null : (
                <>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-2 rounded-b-3xl bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent p-4 pb-8 pr-16 pt-14">
                    <div className="pointer-events-auto flex items-center gap-2">
                      <AvatarHover profile={author} size="h-9 w-9" />
                      <ProfileHover profile={author} className={`truncate text-sm font-bold ${NAME_LINK_ON_DARK}`}>{author.name}</ProfileHover>
                      {author.verified ? <VerifiedSeal /> : null}
                    </div>
                    <p className="text-sm font-bold">{short.title}</p>
                    {short.caption ? <p className="line-clamp-3 text-xs text-white/85">{short.caption}</p> : null}
                    <p className="text-xs font-semibold text-violet-200">{short.hashtags.join(" ")}</p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      {short.petTag ? <span className="rounded-full bg-white/15 px-2 py-0.5">{short.petTag.name}</span> : null}
                      {short.aiGenerated ? <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5"><Sparkles className="h-3 w-3" /> Creado con IA</span> : null}
                    </div>
                  </div>
  
                  <div ref={actionsRef} className="absolute bottom-10 right-2 z-10 flex flex-col items-center gap-3">
                    <ReactionPicker key={short.id} stack={{ count: reactionCount }} value={short.userReaction} onReact={(type) => attempt(() => reactToShort(short.id, type))} />
                    <Action label="Comentarios" count={short.comments.length} active={commentsOpen} onClick={() => setCommentsOpen((value) => !value)}>
                      <MessageCircle className="h-5 w-5" />
                    </Action>
                    <Action label={short.saved ? "Quitar de guardados" : "Guardar"} active={short.saved} onClick={() => attempt(() => toggleSavedShort(short.id), short.saved ? "Quitado de guardados" : "Short guardado")}>
                      <Bookmark className={`h-5 w-5 ${short.saved ? "fill-current" : ""}`} />
                    </Action>
                    <Action label="Compartir" count={short.shares} onClick={() => setSharing(true)}>
                      <ShareIcon />
                    </Action>
                    <div ref={menuRef} className="relative">
                      <button type="button" aria-label="Más opciones" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)} className={circleClass}>
                        <MoreHorizontal className="h-5 w-5" />
                      </button>
                      {menuOpen ? (
                        <div className="pf-rise absolute bottom-0 right-full mr-2 w-52 rounded-2xl border border-white/10 bg-slate-900 p-1.5 text-xs font-semibold shadow-xl">
                          <button type="button" onClick={() => dismiss()} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/10">
                            <ThumbsDown className="h-4 w-4" /> No me interesa
                          </button>
                          <p className="flex items-center gap-2 border-t border-white/10 px-3 pb-1 pt-2 text-[10px] uppercase tracking-wide text-white/60"><Flag className="h-3 w-3" /> Reportar</p>
                          {REPORT_REASONS.map((reason) => (
                            <button key={reason} type="button" onClick={() => dismiss(reason)} className="block w-full rounded-xl px-3 py-1.5 text-left hover:bg-white/10">{reason}</button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
  
                  <input
                    type="range"
                    aria-label="Progreso del Short"
                    aria-valuetext={`${formatTime(time)} de ${formatTime(duration)}`}
                    min={0}
                    max={duration || 1}
                    step={0.1}
                    value={Math.min(time, duration || 1)}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      if (videoRef.current) videoRef.current.currentTime = next;
                      setTime(next);
                    }}
                    className="absolute inset-x-4 bottom-2 h-1 w-[calc(100%-2rem)] cursor-pointer accent-violet-400"
                  />
                </>
              )}
            </div>
  
            <div className="hidden flex-col gap-3 sm:flex">
              <button type="button" aria-label="Short anterior" disabled={index === 0} onClick={() => go(-1)} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30">
                <ChevronUp className="h-6 w-6" />
              </button>
              <button type="button" aria-label="Short siguiente" disabled={index === shorts.length - 1} onClick={() => go(1)} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30">
                <ChevronDown className="h-6 w-6" />
              </button>
            </div>
          </div>
  
          {commentsOpen && !clean ? (
            <aside aria-label="Comentarios del Short" className="pf-rise m-2 flex h-[55%] shrink-0 flex-col overflow-hidden rounded-3xl bg-white text-slate-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15 dark:bg-[#111827] dark:text-white lg:m-3 lg:ml-0 lg:mt-0 lg:h-auto lg:w-[420px] xl:w-[440px]">
              <div className="shrink-0 space-y-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold">Comentarios</h2>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">{short.comments.length}</span>
                  <button type="button" aria-label="Cerrar comentarios" onClick={() => setCommentsOpen(false)} className="ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <AvatarHover profile={author} size="h-8 w-8" />
                  <p className="flex min-w-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="shrink-0">Short de</span>
                    <ProfileHover profile={author} className={`truncate font-bold text-slate-900 dark:text-white ${NAME_LINK}`}>{author.name}</ProfileHover>
                    {author.verified ? <VerifiedSeal /> : null}
                  </p>
                </div>
              </div>
              <Comments key={short.id} post={short} members={members} actions={SHORT_COMMENTS} variant="panel" />
            </aside>
          ) : null}
        </div>
  
        {hiddenId ? (
          <p role="status" className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-xl">
            Short oculto
            <button type="button" onClick={() => { if (attempt(() => setShortHidden(hiddenId, false))) { setActiveId(hiddenId); setHiddenId(""); } }} className="font-bold text-violet-600 hover:underline">Deshacer</button>
          </p>
        ) : null}
  
        {sharing ? (
          <ShareMenu
            post={{ id: short.id, authorName: author.name, authorAvatar: author.avatar, text: short.caption || short.title, audience: short.audience, mediaType: "video", mediaUrl: short.mediaUrl, video: short }}
            members={members}
            isShort
            onShare={() => addShortShare(short.id)}
            onClose={() => setSharing(false)}
          />
        ) : null}
      </div>
    </ProfileNavigateContext.Provider>,
    document.body,
  );
}
