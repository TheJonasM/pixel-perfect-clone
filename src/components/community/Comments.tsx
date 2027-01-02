import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ChevronDown, ImagePlay, ImagePlus, Pin, PinOff, Send, Smile, X } from "lucide-react";
import { addComment, reactToComment, timeLabel, togglePinComment, type CommentInput } from "@/services/communityService";
import type { CommunityComment, CommunityMember, CommunityPost, ReactionType } from "@/types/community";
import { ReactionPicker } from "./ReactionPicker";
import {
  attempt, AvatarHover, BRAND_GRADIENT, GifMedia, GifPicker, isRoleBadge, NAME_LINK, notify, profileFor, ProfileHover, REACTION_TYPES,
  ReactionBadge, readMedia, RoleBadge, useDismiss, useMe,
} from "./shared";
import { TranslatableText } from "./TranslatableText";

const EMOJI_GROUPS = [
  { title: "Caritas", emojis: ["😀", "😂", "🥰", "😍", "😊", "🥹", "😢", "😮"] },
  { title: "Gestos y cariño", emojis: ["👏", "🙌", "🙏", "💪", "❤️", "🔥", "✨", "🎉"] },
  { title: "Mascotas", emojis: ["🐶", "🐱", "🐾", "🦴"] },
];
const popoverClass = "pf-rise pf-thin-scroll max-h-[min(15rem,32dvh)] space-y-2 overflow-y-auto rounded-2xl border border-violet-300/60 bg-white p-3 shadow-2xl shadow-violet-500/15 ring-1 ring-violet-400/10 dark:border-violet-300/25 dark:bg-slate-800";
const popoverTitle = "text-[10px] font-bold uppercase tracking-wide text-slate-400";
const idleClass = "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]";

/** Anything that holds a comment thread: a publication or a Short. */
export type CommentTarget = Pick<CommunityPost, "id" | "comments" | "pinnedCommentId">;

export interface CommentActions {
  add: (targetId: string, input: CommentInput) => void;
  react: (targetId: string, commentId: string, type: ReactionType) => void;
  pin: (targetId: string, commentId: string) => void;
}

const POST_ACTIONS: CommentActions = { add: addComment, react: reactToComment, pin: togglePinComment };

function Composer({ postId, actions, parentId, mention = "", autoFocus = false, elevated = false, onSent }: {
  postId: string;
  actions: CommentActions;
  parentId?: string;
  mention?: string;
  autoFocus?: boolean;
  /** Larger pill, for the side panel. */
  elevated?: boolean;
  onSent?: () => void;
}) {
  const me = useMe();
  const [text, setText] = useState(mention);
  const [photo, setPhoto] = useState("");
  const [panel, setPanel] = useState<"gif" | "emoji" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(panel !== null, () => setPanel(null), rootRef);

  const publish = (content: { text?: string; imageUrl?: string; gifUrl?: string }) => {
    const saved = attempt(() => actions.add(postId, {
      authorName: me.name,
      authorAvatar: me.avatar,
      ...(me.roleBadge ? { authorBadge: me.roleBadge } : {}),
      ...(parentId ? { parentId } : {}),
      ...content,
    }));
    if (saved) {
      setText(mention);
      setPhoto("");
      setPanel(null);
      onSent?.();
    }
  };
  const ready = Boolean(photo) || (text.trim() !== "" && text.trim() !== mention.trim());
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (ready) publish({ ...(message ? { text: message } : {}), ...(photo ? { imageUrl: photo } : {}) });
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
    <div ref={rootRef} className="space-y-2">
      {photo ? (
        <div className="relative w-fit">
          <img src={photo} alt="Foto adjunta" className="h-20 w-20 rounded-xl object-cover" />
          <button type="button" aria-label="Quitar foto" onClick={() => setPhoto("")} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-white dark:bg-slate-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <form onSubmit={submit} className="flex items-center gap-2">
        <div className={`flex min-w-0 flex-1 items-center gap-0.5 rounded-full border border-slate-200/95 pl-4 pr-1 focus-within:ring-2 dark:border-white/12 ${elevated ? "bg-white py-0.5 shadow-sm focus-within:border-[#F43F5E]/70 focus-within:ring-violet-500/35 dark:bg-slate-800" : "bg-slate-50/85 focus-within:border-violet-400 focus-within:ring-violet-500/25 dark:bg-white/[0.04]"}`}>
          <input
            ref={inputRef}
            value={text}
            autoFocus={autoFocus}
            onChange={(event) => setText(event.target.value)}
            maxLength={300}
            aria-label={parentId ? "Escribir una respuesta" : "Escribir un comentario"}
            placeholder={parentId ? "Escribe una respuesta…" : "Escribe un comentario…"}
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <label aria-label="Subir foto" data-tip="Subir foto" className={`pf-tip pf-tip-top focus-within:ring-2 focus-within:ring-violet-500/40 ${tool(false)}`}>
            <ImagePlus className="h-4 w-4" />
            <input type="file" accept="image/*" onChange={(event) => void attach(event)} className="sr-only" />
          </label>
          <button type="button" aria-label="Insertar emoticón" data-tip="Emoticones" aria-haspopup="dialog" aria-expanded={panel === "emoji"} onClick={() => toggle("emoji")} className={`pf-tip pf-tip-top ${tool(panel === "emoji")}`}>
            <Smile className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Responder con GIF" data-tip="GIF" aria-haspopup="dialog" aria-expanded={panel === "gif"} onClick={() => toggle("gif")} className={`pf-tip pf-tip-top ${tool(panel === "gif")}`}>
            <ImagePlay className="h-4 w-4" />
          </button>
        </div>
        <button type="submit" aria-label={parentId ? "Publicar respuesta" : "Publicar comentario"} data-tip="Publicar" disabled={!ready} className={`pf-tip pf-tip-top pf-tip-end grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition enabled:hover:scale-110 disabled:opacity-40 ${BRAND_GRADIENT}`}>
          <Send className="h-4 w-4" />
        </button>
      </form>

      {panel === "emoji" ? (
        <div role="dialog" aria-label="Emoticones" className={popoverClass}>
          {EMOJI_GROUPS.map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className="space-y-1">
              <p className={popoverTitle}>{group.title}</p>
              <div className="grid grid-cols-8 gap-1">
                {group.emojis.map((emoji) => (
                  <button key={emoji} type="button" aria-label={`Insertar ${emoji}`} onClick={() => insert(emoji)} className="grid aspect-square w-full place-items-center rounded-xl text-lg transition hover:scale-110 hover:bg-violet-50 motion-reduce:hover:scale-100 dark:hover:bg-violet-500/20">
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {panel === "gif" ? (
        <div role="dialog" aria-label="GIFs" className={popoverClass}>
          <p className={popoverTitle}>GIFs de mascotas</p>
          <GifPicker onSelect={(id) => publish({ gifUrl: id })} />
        </div>
      ) : null}
    </div>
  );
}

function CommentRow({ post, actions, comment, members, small = false, onReply }: {
  post: CommentTarget;
  actions: CommentActions;
  comment: CommunityComment;
  members: CommunityMember[];
  small?: boolean;
  onReply: () => void;
}) {
  const me = useMe();
  const profile = profileFor(comment.authorName, comment.authorAvatar, members, me);
  const badge = comment.authorBadge ?? (isRoleBadge(profile.badge) ? profile.badge : undefined);
  const pinned = post.pinnedCommentId === comment.id;
  const counts = REACTION_TYPES.filter((type) => (comment.reactions?.[type] ?? 0) > 0);
  const total = counts.reduce((sum, type) => sum + (comment.reactions?.[type] ?? 0), 0);
  // Pinning is offered on own posts and on the demo ones.
  const canPin = !comment.parentId;

  return (
    <div className="flex items-start gap-2.5">
      <AvatarHover profile={{ ...profile, avatar: comment.authorAvatar }} size={small ? "h-6 w-6" : "h-8 w-8"} />
      <div className="min-w-0">
        {pinned ? (
          <p className="mb-1 flex items-center gap-1 text-[10px] font-bold text-violet-600 dark:text-violet-300">
            <Pin className="h-3 w-3" /> Fijado por el autor
          </p>
        ) : null}
        <div className={`rounded-2xl px-3 py-2 transition-colors ${pinned ? "bg-violet-50 ring-1 ring-violet-200 dark:bg-violet-500/15 dark:ring-violet-300/25" : "bg-slate-100 ring-1 ring-slate-200/80 hover:bg-slate-200/60 dark:bg-white/[0.07] dark:ring-white/[0.08] dark:hover:bg-white/[0.1]"}`}>
          <p className="flex flex-wrap items-center gap-1.5">
            <ProfileHover profile={profile} className={`text-xs font-bold text-slate-900 dark:text-white ${NAME_LINK}`}>{comment.authorName}</ProfileHover>
            <RoleBadge badge={badge} />
          </p>
          {comment.text ? <TranslatableText text={comment.text} translation={comment.translation} className="break-words text-sm text-slate-700 dark:text-slate-200" /> : null}
          {comment.imageUrl ? <img src={comment.imageUrl} alt={`Foto de ${comment.authorName}`} className="mt-1 max-h-52 max-w-full rounded-xl object-cover" /> : null}
          {comment.gifUrl ? <GifMedia value={comment.gifUrl} className="mt-1 h-32 w-44 max-w-full" /> : null}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 px-2 text-[11px] text-slate-400">
          <span>{timeLabel(comment)}</span>
          <ReactionPicker compact value={comment.userReaction} onReact={(type) => attempt(() => actions.react(post.id, comment.id, type))} />
          <button type="button" onClick={onReply} className="rounded-full px-1.5 py-0.5 font-bold text-slate-500 hover:underline dark:text-slate-400">Responder</button>
          {canPin ? (
            <button
              type="button"
              onClick={() => attempt(() => actions.pin(post.id, comment.id), pinned ? "Comentario desfijado" : "Comentario fijado")}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-bold text-slate-500 hover:underline dark:text-slate-400"
            >
              {pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />} {pinned ? "Desfijar" : "Fijar"}
            </button>
          ) : null}
          {total ? (
            <span aria-label={`${total} reacciones`} className="ml-1 inline-flex items-center gap-1 font-semibold">
              <span className="flex -space-x-1">
                {counts.map((type) => <ReactionBadge key={type} type={type} className="h-4 w-4 ring-1 ring-white dark:ring-slate-900" />)}
              </span>
              {total}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Comments({ post, members, actions = POST_ACTIONS, variant = "inline", intro }: {
  post: CommentTarget;
  members: CommunityMember[];
  actions?: CommentActions;
  /** "panel" fills a side card: scrolling thread with the composer pinned below. */
  variant?: "inline" | "panel";
  /** Scrolls with the thread in the panel variant. */
  intro?: ReactNode;
}) {
  const [reply, setReply] = useState<{ rootId: string; to: CommunityComment } | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const roots = post.comments.filter((comment) => !comment.parentId);
  const ordered = [...roots].sort((a, b) => Number(b.id === post.pinnedCommentId) - Number(a.id === post.pinnedCommentId));
  const expand = (id: string) => setExpanded((current) => (current.includes(id) ? current : [...current, id]));

  const listRef = useRef<HTMLDivElement>(null);
  const rootCount = useRef(roots.length);
  // A new comment is brought into view.
  useEffect(() => {
    const list = listRef.current;
    if (list && roots.length > rootCount.current) list.scrollTop = list.scrollHeight;
    rootCount.current = roots.length;
  }, [roots.length]);

  const thread = ordered.length ? (
    <ul className="space-y-3">
      {ordered.map((root) => {
        const replies = post.comments.filter((comment) => comment.parentId === root.id);
        const open = expanded.includes(root.id);
        return (
          <li key={root.id} className="space-y-2">
            <CommentRow post={post} actions={actions} comment={root} members={members} onReply={() => setReply({ rootId: root.id, to: root })} />
            {replies.length || reply?.rootId === root.id ? (
              <div className="ml-4 space-y-2 border-l-2 border-slate-200/80 pl-4 dark:border-white/10">
                {replies.length ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpanded((current) => (open ? current.filter((id) => id !== root.id) : [...current, root.id]))}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                    {open ? "Ocultar respuestas" : `Ver ${replies.length} ${replies.length === 1 ? "respuesta" : "respuestas"}`}
                  </button>
                ) : null}
                {open ? replies.map((item) => (
                  <CommentRow key={item.id} small post={post} actions={actions} comment={item} members={members} onReply={() => setReply({ rootId: root.id, to: item })} />
                )) : null}
                {reply?.rootId === root.id ? (
                  <Composer
                    key={reply.to.id}
                    autoFocus
                    postId={post.id}
                    actions={actions}
                    parentId={root.id}
                    mention={`@${reply.to.authorName} `}
                    onSent={() => { expand(root.id); setReply(null); }}
                  />
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="text-xs text-slate-400">Sé la primera persona en comentar.</p>
  );

  if (variant === "panel") {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div ref={listRef} className="pf-thin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {intro}
          {thread}
        </div>
        <div className="shrink-0 border-t border-slate-200/80 bg-slate-50 p-3 shadow-[0_-14px_28px_-20px_rgba(15,23,42,0.55)] dark:border-white/10 dark:bg-slate-900">
          <Composer elevated postId={post.id} actions={actions} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
      {thread}
      <Composer postId={post.id} actions={actions} />
    </div>
  );
}
