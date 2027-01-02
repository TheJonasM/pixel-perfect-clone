import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play, Send, Siren, X } from "lucide-react";
import { playReactionSound } from "@/lib/communitySounds";
import { ME_ID, markStoryViewed, reactToStory, replyToStory, timeLabel } from "@/services/communityService";
import type { CommunityMember, CommunityStory, ReactionType } from "@/types/community";
import {
  attempt, AvatarHover, BRAND_GRADIENT, LocationSticker, REACTION_TYPES, ReactionBadge, REACTIONS, STICKER_POSITION,
  StoryMedia, StoryMusicWidget, NAME_LINK_ON_DARK, profileFor, ProfileHover, ProfileNavigateContext, useMe,
} from "./shared";
import { BackButton } from "./CommunityModal";

const STORY_MS = 6000;
const TICK_MS = 100;
const BURST_MS = 900;

const KIND_LABEL = {
  urgent_search: "Búsqueda urgente",
  reunion: "Reencuentro verificado",
  moment: "Momento",
};

export function StoryViewerModal({ stories, members, startIndex, archived = false, onClose }: {
  stories: CommunityStory[];
  members: CommunityMember[];
  startIndex: number;
  /** Highlights and archived stories take no reactions or replies. */
  archived?: boolean;
  onClose: () => void;
}) {
  const me = useMe();
  const [profileOpen, setProfileOpen] = useState(false);
  const [index, setIndex] = useState(startIndex);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [typing, setTyping] = useState(false);
  const [reply, setReply] = useState("");
  const [burst, setBurst] = useState<ReactionType | null>(null);
  const [musicOn, setMusicOn] = useState(true);
  const dialogRef = useRef<HTMLDivElement>(null);
  const story = stories[index];
  const storyId = story?.id;

  const go = (next: number) => {
    if (next >= stories.length) return onClose();
    setIndex(Math.max(0, next));
    setElapsed(0);
    setReply("");
    setBurst(null);
    setMusicOn(true);
    setProfileOpen(false);
    return undefined;
  };
  const goRef = useRef(go);
  goRef.current = go;
  const indexRef = useRef(index);
  indexRef.current = index;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (storyId) attempt(() => markStoryViewed(storyId));
  }, [storyId]);

  useEffect(() => {
    if (paused || typing || burst || profileOpen) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => value + TICK_MS), TICK_MS);
    return () => window.clearInterval(timer);
  }, [paused, typing, burst, profileOpen]);

  useEffect(() => {
    if (elapsed >= STORY_MS) goRef.current(indexRef.current + 1);
  }, [elapsed]);

  useEffect(() => {
    if (!burst) return undefined;
    const timer = window.setTimeout(() => setBurst(null), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [burst]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowRight") goRef.current(indexRef.current + 1);
      if (event.key === "ArrowLeft") goRef.current(indexRef.current - 1);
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

  if (!story) return null;

  const react = (type: ReactionType) => {
    const adding = story.reaction !== type;
    if (!attempt(() => reactToStory(story.id, type))) return;
    setBurst(adding ? type : null);
    if (adding) playReactionSound(type);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = reply.trim();
    if (message && attempt(() => replyToStory(story.id, message), `Respuesta para ${story.authorName} guardada`)) setReply("");
  };
  const control = "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20";

  const profile = profileFor(story.authorName, story.authorAvatar, members, me);
  const arrow = "grid h-12 w-12 place-items-center rounded-full border border-white/40 bg-slate-950/50 text-white shadow-lg backdrop-blur-md transition group-hover:scale-110 group-hover:bg-slate-950/70 motion-reduce:transform-none";

  // The bottom padding leaves room for notices, so they never cover the story.
  return createPortal(
    <ProfileNavigateContext.Provider value={onClose}>
      <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/90 pb-20 backdrop-blur-md sm:px-6 sm:pt-6">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`Historia de ${story.authorName}`}
          className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-b-3xl bg-slate-900 text-white outline-none sm:max-h-[860px] sm:rounded-3xl sm:ring-1 sm:ring-white/10"
        >
          <header className="shrink-0 space-y-3 p-4">
            <div className="flex gap-1" aria-hidden="true">
              {stories.map((item, position) => (
                <span key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <span
                    className="block h-full rounded-full bg-white"
                    style={{ width: position < index ? "100%" : position === index ? `${Math.min(100, (elapsed / STORY_MS) * 100)}%` : "0%" }}
                  />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <BackButton dark onClick={onClose} />
              <AvatarHover key={`avatar-${story.id}`} profile={{ ...profile, avatar: story.authorAvatar }} onOpenChange={setProfileOpen} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  <ProfileHover key={`name-${story.id}`} profile={profile} onOpenChange={setProfileOpen} className={NAME_LINK_ON_DARK}>{story.authorName}</ProfileHover>
                </p>
                <p className="truncate text-xs text-white/60">{KIND_LABEL[story.kind]} · {timeLabel(story)}</p>
              </div>
              <button type="button" aria-label={paused ? "Reanudar" : "Pausar"} data-tip={paused ? "Reanudar" : "Pausar"} onClick={() => setPaused((value) => !value)} className={`pf-tip pf-tip-end ${control}`}>
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button type="button" aria-label="Cerrar historia" data-tip="Cerrar" onClick={onClose} className="pf-tip pf-tip-end grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-slate-900 transition hover:scale-110 motion-reduce:transform-none">
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>
  
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <StoryMedia key={story.id} story={story} className="h-full w-full text-2xl" labels />
            <button type="button" aria-label="Historia anterior" onClick={() => go(index - 1)} className="group absolute inset-y-0 left-0 flex w-1/2 items-center justify-start pl-2">
              {index > 0 ? <span className={arrow}><ChevronLeft className="h-6 w-6" /></span> : null}
            </button>
            <button type="button" aria-label="Historia siguiente" onClick={() => go(index + 1)} className="group absolute inset-y-0 right-0 flex w-1/2 items-center justify-end pr-2">
              <span className={arrow}><ChevronRight className="h-6 w-6" /></span>
            </button>
            {story.location ? (
              <div className={`pointer-events-none absolute inset-0 flex justify-center p-3 ${STICKER_POSITION[story.stickerAt ?? "top"]}`}>
                <LocationSticker place={story.location} />
              </div>
            ) : null}
            {burst ? (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
                <span className="pf-burst" style={{ color: REACTIONS[burst].color }}>
                  <ReactionBadge type={burst} className="h-28 w-28 shadow-2xl ring-4 ring-white/80" />
                </span>
              </div>
            ) : null}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 bg-gradient-to-t from-slate-950/90 to-transparent p-4 pt-16">
              {story.musicTrack ? <StoryMusicWidget key={story.id} track={story.musicTrack} playing={musicOn} onToggle={() => setMusicOn((value) => !value)} /> : null}
              {story.image && story.caption ? <p className="text-sm font-semibold leading-snug">{story.caption}</p> : null}
            </div>
          </div>
  
          <footer className="shrink-0 space-y-2 p-4">
            {archived || story.authorId === ME_ID ? (
              <p className="text-center text-xs text-white/60">{archived ? `Momento destacado · ${story.album ?? "Momentos"}` : `Tu historia · visible para ${story.audience === "friends" ? "tus amigos" : "toda la comunidad"}`}</p>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-1.5">
                  {REACTION_TYPES.map((type) => {
                    const active = story.reaction === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        onClick={() => react(type)}
                        className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[10px] font-semibold transition hover:-translate-y-0.5 ${active ? "bg-white/20" : "bg-white/10 hover:bg-white/20"}`}
                      >
                        <ReactionBadge type={type} className={`h-7 w-7 ${active ? "ring-2 ring-white" : ""}`} />
                        {REACTIONS[type].label}
                      </button>
                    );
                  })}
                </div>
                {story.kind === "urgent_search" && story.alertId ? (
                  <Link to="/alerts/$id" params={{ id: story.alertId }} hash="sighting" className={`flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold ${BRAND_GRADIENT}`}>
                    <Siren className="h-4 w-4" /> Reportar avistamiento
                  </Link>
                ) : (
                  <form onSubmit={submit} className="flex items-center gap-2">
                    <input
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      onFocus={() => setTyping(true)}
                      onBlur={() => setTyping(false)}
                      maxLength={200}
                      aria-label="Respuesta rápida"
                      placeholder="Enviar respuesta rápida…"
                      className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm outline-none placeholder:text-white/40 focus:border-violet-400"
                    />
                    <button type="submit" aria-label="Enviar" data-tip="Enviar respuesta" disabled={!reply.trim()} className={`pf-tip pf-tip-top pf-tip-end grid h-10 w-10 shrink-0 place-items-center rounded-full disabled:opacity-40 ${BRAND_GRADIENT}`}>
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </>
            )}
          </footer>
        </div>
      </div>
    </ProfileNavigateContext.Provider>,
    document.body,
  );
}
