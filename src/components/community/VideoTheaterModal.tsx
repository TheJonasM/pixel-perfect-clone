import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, X } from "lucide-react";
import { reactToPost, timeLabel, toggleSaved } from "@/services/communityService";
import type { CommunityMember, CommunityPost, CommunityVideo } from "@/types/community";
import { Comments } from "./Comments";
import { BackButton } from "./CommunityModal";
import { CommunityVideoPlayer } from "./CommunityVideoPlayer";
import { ShareIcon } from "./icons";
import { ReactionPicker } from "./ReactionPicker";
import { ShareMenu } from "./ShareMenu";
import { attempt, AvatarHover, NAME_LINK, ProfileHover, ProfileNavigateContext, REACTION_TYPES, VerifiedSeal, type Profile } from "./shared";
import { TranslatableText } from "./TranslatableText";
import { useModalLayer } from "./videoStore";

const actionClass = "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition hover:bg-slate-100 dark:hover:bg-white/[0.06]";

export function VideoTheaterModal({ post, video, profile, members, startAt, onClose }: {
  post: CommunityPost;
  video: CommunityVideo;
  profile: Profile;
  members: CommunityMember[];
  startAt: number;
  /** Receives the playback position so the feed can resume there. */
  onClose: (time: number) => void;
}) {
  const isTop = useModalLayer();
  const time = useRef(startAt);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const closeRef = useRef(() => onClose(time.current));
  closeRef.current = () => onClose(time.current);
  const total = REACTION_TYPES.reduce((sum, type) => sum + post.reactions[type], 0);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !isTop() || document.fullscreenElement) return;
      // An open popover closes first.
      if (dialogRef.current?.querySelector('[aria-haspopup="dialog"][aria-expanded="true"]')) return;
      event.preventDefault();
      closeRef.current();
    };
    document.body.style.overflow = "hidden";
    // Capture phase, so popovers are still open when Escape is evaluated.
    window.addEventListener("keydown", onKey, true);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey, true);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [isTop]);

  return createPortal(
    <ProfileNavigateContext.Provider value={() => closeRef.current()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Video de ${post.authorName}`} className="fixed inset-0 z-[1300] flex items-center justify-center bg-[#090E1A] outline-none">
        <div className="flex h-full w-full max-w-[90rem] flex-col lg:max-h-[54rem] lg:flex-row">
        <div className="relative flex h-[46vh] shrink-0 flex-col bg-slate-950 pt-14 lg:h-full lg:min-w-0 lg:flex-1">
          <div className="absolute left-3 top-3 z-10"><BackButton dark onClick={() => closeRef.current()} /></div>
          <div className="min-h-0 flex-1">
            <CommunityVideoPlayer video={video} label={`Video de ${post.authorName}`} variant="theater" startAt={startAt} isTopLayer={isTop} onTime={(value) => { time.current = value; }} />
          </div>
        </div>
  
        <aside aria-label="Comentarios del video" className="m-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15 dark:bg-[#111827] lg:m-3 lg:w-[420px] lg:flex-none xl:w-[440px]">
          <header className="shrink-0 space-y-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Comentarios</h2>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">{post.comments.length}</span>
              <button type="button" aria-label="Cerrar video" onClick={() => closeRef.current()} className="ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <AvatarHover profile={profile} size="h-9 w-9" />
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="shrink-0">Video de</span>
                  <ProfileHover profile={profile} className={`truncate font-bold text-slate-900 dark:text-white ${NAME_LINK}`}>{post.authorName}</ProfileHover>
                  {profile.verified ? <VerifiedSeal /> : null}
                </p>
                <p className="truncate text-[11px] text-slate-400">{timeLabel(post)}{post.location ? ` · ${post.location}` : ""}</p>
              </div>
            </div>
          </header>
  
          <Comments
            post={post}
            members={members}
            variant="panel"
            intro={
              <>
                {post.text ? <TranslatableText text={post.text} translation={post.translation} className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200" /> : null}
                <p className="text-xs font-semibold text-slate-400">{total} {total === 1 ? "reacción" : "reacciones"}</p>
                <div className="flex flex-wrap items-center gap-1 border-y border-slate-200/70 py-2 text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <ReactionPicker value={post.userReaction} onReact={(type) => attempt(() => reactToPost(post.id, type))} />
                  <span className="flex-1" />
                  <button type="button" aria-pressed={post.saved} onClick={() => attempt(() => toggleSaved(post.id), post.saved ? "Quitado de guardados" : "Publicación guardada")} className={`${actionClass} ${post.saved ? "text-violet-600 dark:text-violet-300" : ""}`}>
                    <Bookmark className={`h-4 w-4 ${post.saved ? "fill-current" : ""}`} /> {post.saved ? "Guardado" : "Guardar"}
                  </button>
                  <button type="button" aria-haspopup="dialog" onClick={() => setSharing(true)} className={actionClass}>
                    <ShareIcon /> Compartir
                  </button>
                </div>
              </>
            }
          />
        </aside>
        </div>
        {sharing ? <ShareMenu post={post} members={members} onClose={() => setSharing(false)} /> : null}
      </div>
    </ProfileNavigateContext.Provider>,
    document.body,
  );
}
