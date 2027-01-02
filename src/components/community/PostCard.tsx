import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import {
  Bookmark, CalendarDays, Check, Heart, MapPin, MessageCircle, PawPrint, Sparkles, Users,
} from "lucide-react";
import { playReactionSound } from "@/lib/communitySounds";
import { ME_ID, reactToPost, timeLabel, toggleJoinPlaydate, toggleSaved, votePoll } from "@/services/communityService";
import type { CommunityMember, CommunityPost, CommunityVideo } from "@/types/community";
import {
  attempt, Avatar, AvatarHover, GifMedia, isRoleBadge, MusicPill, NAME_LINK, Photo, profileFor, ProfileHover, REACTION_TYPES, ReactionBadge, REACTIONS,
  RelationButton, RoleBadge, useMe, VerifiedSeal, type Profile,
} from "./shared";
import { Comments } from "./Comments";
import { BackButton } from "./CommunityModal";
import { CommunityVideoPlayer } from "./CommunityVideoPlayer";
import { ShareIcon } from "./icons";
import { PhotoCarousel } from "./PhotoCarousel";
import { PollView } from "./PollView";
import { PostMenu } from "./PostMenu";
import { ReactionPicker } from "./ReactionPicker";
import { ReactionsModal } from "./ReactionsModal";
import { ShareMenu } from "./ShareMenu";
import { TranslatableText } from "./TranslatableText";
import { VideoTheaterModal } from "./VideoTheaterModal";

const actionClass = "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition";
const idleClass = "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]";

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

function Playdate({ post, members }: { post: CommunityPost; members: CommunityMember[] }) {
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
              <AvatarHover key={person.name} profile={profileFor(person.name, person.avatar, members, me)} size="h-8 w-8" ringed />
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

/** Videos saved before the metadata existed get it derived from the post. */
function videoOf(post: CommunityPost): CommunityVideo {
  const createdAt = post.createdAt ?? "";
  return post.video ?? { id: `${post.id}-video`, authorId: post.authorId, createdAt, updatedAt: post.updatedAt ?? createdAt, mediaUrl: post.mediaUrl!, thumbnailUrl: "", durationSec: 0, captions: [] };
}

/** `member` is the author when they are a neighbor; absent for own and official posts. */
export function PostCard({ post, member, members, context, readOnly = false, onHashtag }: {
  post: CommunityPost;
  member: CommunityMember | undefined;
  members: CommunityMember[];
  /** Social note above the card, such as a friend's reaction. */
  context?: string | undefined;
  /** Hides the owner's menu, as a visitor would see the card. */
  readOnly?: boolean;
  onHashtag: (tag: string) => void;
}) {
  const me = useMe();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [theaterAt, setTheaterAt] = useState<number | null>(null);
  const [resumeAt, setResumeAt] = useState<number>();
  const video = post.mediaUrl && post.mediaType === "video" ? videoOf(post) : null;
  const pets = post.petTags ?? (post.petTag ? [post.petTag] : []);
  const self = post.authorId === ME_ID;
  const profile: Profile = self
    ? { ...me, userId: ME_ID, badge: post.authorBadge, member: undefined, self: true }
    : member
      ? { userId: member.id, name: member.name, handle: member.handle, avatar: member.avatar, verified: member.verified, badge: member.badge, member, self: false }
      : { userId: post.authorId, name: post.authorName, handle: post.authorHandle, avatar: post.authorAvatar, verified: true, badge: post.authorBadge, member: undefined, self: false };

  return (
    // Popovers must be able to leave the card and sit above its neighbors.
    <article id={post.id} className="pf-bento-panel scroll-mt-20 space-y-4 overflow-visible p-4 has-[[aria-expanded=true]]:z-20 sm:p-5">
      {context ? (
        <p className="flex items-center gap-1.5 border-b border-slate-200/70 pb-2 text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
          <Heart className="h-3.5 w-3.5 text-rose-500" /> {context}
        </p>
      ) : null}
      <header className="flex items-start gap-3">
        <AvatarHover profile={{ ...profile, avatar: post.authorAvatar }} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <ProfileHover profile={profile} className={`text-sm font-bold text-slate-900 dark:text-white ${NAME_LINK}`}>{post.authorName}</ProfileHover>
            {profile.verified ? <VerifiedSeal /> : null}
            {isRoleBadge(post.authorBadge) ? <RoleBadge badge={post.authorBadge} /> : (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">{post.authorBadge}</span>
            )}
          </p>
          <p className="text-xs text-slate-400">@{post.authorHandle} · {timeLabel(post)}{post.location ? ` · ${post.location}` : ""}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {pets.map((pet) => {
              const content = (
                <>
                  <Avatar src={pet.avatar} name={pet.name} className="h-5 w-5" />
                  {pet.name}{pet.breed && pets.length === 1 ? ` · ${pet.breed}` : ""}
                </>
              );
              const pill = "inline-flex items-center gap-1.5 rounded-full border border-violet-200/80 py-0.5 pl-0.5 pr-2.5 text-[11px] font-semibold text-violet-700 dark:border-violet-300/20 dark:text-violet-200";
              return pet.id ? (
                <Link key={pet.id} to="/pets/$id" params={{ id: pet.id }} className={`${pill} transition hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/15`}>{content}</Link>
              ) : (
                <span key={pet.name} className={pill}>{content}</span>
              );
            })}
            {post.audience === "friends" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <Users className="h-3 w-3" /> Solo amigos
              </span>
            ) : null}
          </div>
        </div>
        {member ? <RelationButton member={member} /> : null}
        {readOnly ? null : <PostMenu post={post} />}
      </header>

      {post.reunionBadge ? (
        <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
          <Check className="h-3.5 w-3.5" /> {post.reunionBadge}
        </p>
      ) : null}
      {post.text ? <TranslatableText text={post.text} translation={post.translation} onHashtag={onHashtag} className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200" /> : null}

      {post.sharedPost ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 transition hover:border-violet-300 dark:border-white/10 dark:hover:border-violet-300/40">
          <div className="flex items-center gap-2 p-3 text-xs font-bold text-slate-900 dark:text-white">
            <AvatarHover profile={profileFor(post.sharedPost.authorName, post.sharedPost.authorAvatar, members, me)} size="h-6 w-6" />
            <ProfileHover profile={profileFor(post.sharedPost.authorName, post.sharedPost.authorAvatar, members, me)} className={`truncate ${NAME_LINK}`}>{post.sharedPost.authorName}</ProfileHover>
          </div>
          <a href={`/community?${post.sharedPost.isShort ? "short" : "post"}=${encodeURIComponent(post.sharedPost.id)}`} className="block">
            {post.sharedPost.image ? <Photo src={post.sharedPost.image} alt="" className="h-56 w-full" /> : null}
            <span className="line-clamp-4 block p-3 text-sm text-slate-600 dark:text-slate-300">{post.sharedPost.text}</span>
          </a>
        </div>
      ) : null}
      {post.mediaUrls && post.mediaUrls.length > 1 ? <PhotoCarousel photos={post.mediaUrls} alt={pets[0]?.name ?? `Fotos de ${post.authorName}`} beforeAfter={Boolean(post.beforeAfter)} /> : null}
      {post.mediaUrl && post.mediaType === "image" && (post.mediaUrls?.length ?? 0) < 2 ? <PostImage post={post} /> : null}
      {video ? <CommunityVideoPlayer video={video} label={`Video de ${post.authorName}`} startAt={resumeAt} onTheater={setTheaterAt} /> : null}
      {post.mediaUrl && post.mediaType === "gif" ? <GifMedia value={post.mediaUrl} className="h-72 w-full" /> : null}
      {post.aiGenerated ? (
        <p className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
          <Sparkles className="h-3 w-3" /> Contenido con IA
        </p>
      ) : null}
      {post.musicTrack ? <MusicPill track={post.musicTrack} /> : null}
      {post.poll ? <PollView poll={post.poll} onVote={(optionId) => attempt(() => votePoll(post.id, optionId))} /> : null}
      {post.playdate ? <Playdate post={post} members={members} /> : null}

      <div className="flex items-center justify-between gap-3">
        <ReactionSummary post={post} members={members} />
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {post.comments.length ? (
            <button type="button" onClick={() => setCommentsOpen((value) => !value)} className="hover:underline">
              {post.comments.length} {post.comments.length === 1 ? "comentario" : "comentarios"}
            </button>
          ) : null}
          {post.shares ? <span>{post.shares} {post.shares === 1 ? "compartido" : "compartidos"}</span> : null}
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-1 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <ReactionPicker value={post.userReaction} onReact={(type) => attempt(() => reactToPost(post.id, type))} />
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
        <button type="button" aria-label="Compartir" data-tip="Compartir" aria-haspopup="dialog" onClick={() => setSharing(true)} className={`pf-tip pf-tip-top pf-tip-end ${actionClass} ${idleClass}`}>
          <ShareIcon />
          <span className="hidden sm:inline">Compartir</span>
        </button>
      </footer>

      {commentsOpen ? <Comments post={post} members={members} /> : null}
      {sharing ? <ShareMenu post={post} members={members} onClose={() => setSharing(false)} /> : null}
      {video && theaterAt !== null ? (
        <VideoTheaterModal post={post} video={video} profile={profile} members={members} startAt={theaterAt} onClose={(time) => { setTheaterAt(null); setResumeAt(time); }} />
      ) : null}
    </article>
  );
}
