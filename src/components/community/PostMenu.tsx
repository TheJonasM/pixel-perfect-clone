import { useRef, useState } from "react";
import { Bookmark, ChevronLeft, EyeOff, Flag, Link2, MoreHorizontal, Pin, VolumeX } from "lucide-react";
import { getPinnedPostId, ME_ID, muteAuthor, reportPost, setPostHidden, togglePinnedPost, toggleSaved } from "@/services/communityService";
import type { CommunityPost } from "@/types/community";
import { attempt, copyLink, useDismiss } from "./shared";

const REPORT_REASONS = ["Spam o publicidad", "Información falsa", "Maltrato animal", "Lenguaje ofensivo", "Venta de animales"];

export function PostMenu({ post }: { post: CommunityPost }) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    setReporting(false);
  };
  useDismiss(open, close, ref);
  const run = (action: () => void) => () => {
    close();
    action();
  };
  const item = "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-60 dark:text-slate-200 dark:hover:bg-white/[0.07]";

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" aria-label="Más opciones" data-tip="Más opciones" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))} className={`grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06] ${open ? "" : "pf-tip pf-tip-end"}`}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div className="pf-rise absolute right-0 top-full z-30 mt-1 w-56 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-800">
          {reporting ? (
            <>
              <button type="button" className={item} onClick={() => setReporting(false)}>
                <ChevronLeft className="h-4 w-4" /> ¿Por qué la reportas?
              </button>
              {REPORT_REASONS.map((reason) => (
                <button key={reason} type="button" className={`${item} pl-9`} onClick={run(() => attempt(() => reportPost(post.id, reason), "Reporte guardado en este dispositivo (demo)"))}>
                  {reason}
                </button>
              ))}
            </>
          ) : (
            <>
              <button type="button" className={item} onClick={run(() => attempt(() => toggleSaved(post.id), post.saved ? "Quitado de guardados" : "Publicación guardada"))}>
                <Bookmark className={`h-4 w-4 text-violet-500 ${post.saved ? "fill-current" : ""}`} /> {post.saved ? "Quitar de guardados" : "Guardar"}
              </button>
              <button type="button" className={item} onClick={run(() => void copyLink(`${window.location.origin}/community?post=${encodeURIComponent(post.id)}`, "Enlace copiado"))}>
                <Link2 className="h-4 w-4 text-violet-500" /> Copiar enlace
              </button>
              <button type="button" className={item} onClick={run(() => attempt(() => setPostHidden(post.id, true)))}>
                <EyeOff className="h-4 w-4 text-slate-500" /> No me interesa
              </button>
              {post.authorId === ME_ID ? (
                <button type="button" className={item} onClick={run(() => attempt(() => togglePinnedPost(post.id), getPinnedPostId() === post.id ? "Publicación desfijada" : "Fijada en tu perfil"))}>
                  <Pin className="h-4 w-4 text-violet-500" /> {getPinnedPostId() === post.id ? "Desfijar del perfil" : "Fijar en mi perfil"}
                </button>
              ) : null}
              {post.authorId !== ME_ID ? (
                <button type="button" className={item} onClick={run(() => attempt(() => muteAuthor({ id: post.authorId, name: post.authorName })))}>
                  <VolumeX className="h-4 w-4 text-slate-500" /> Silenciar usuario
                </button>
              ) : null}
              <button type="button" disabled={post.reported} className={item} onClick={() => setReporting(true)}>
                <Flag className="h-4 w-4 text-rose-500" /> {post.reported ? "Publicación reportada" : "Reportar publicación"}
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
