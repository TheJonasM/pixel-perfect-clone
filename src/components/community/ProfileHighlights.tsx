import { useState, type FormEvent } from "react";
import { Archive, Check, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { deleteHighlight, listHighlightedStoryIds, listStoryArchive, saveHighlight, timeLabel, toggleHighlightedStory } from "@/services/communityService";
import type { CommunityMember, CommunityStory, ProfileHighlight } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import { attempt, BRAND_GRADIENT, StoryMedia } from "./shared";
import { StoryViewerModal } from "./StoryViewerModal";

export function StoryArchiveModal({ viewer, onClose }: { viewer: { name: string; avatar: string }; onClose: () => void }) {
  // The profile reloads on every save, which re-renders this list with fresh data.
  const stories = listStoryArchive(viewer);
  const highlighted = listHighlightedStoryIds();
  return (
    <CommunityModal
      title="Archivo de Historias"
      description="Elige cuáles aparecen en Momentos Destacados"
      icon={<span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white ${BRAND_GRADIENT}`}><Archive className="h-5 w-5" /></span>}
      onBack={onClose}
      onClose={onClose}
      footer={<button type="button" onClick={onClose} className={secondaryButtonClass}>Listo</button>}
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stories.map((story) => {
          const on = highlighted.includes(story.id);
          return (
            <li key={story.id} className="space-y-1.5">
              <StoryMedia story={story} className="aspect-[3/4] w-full overflow-hidden rounded-2xl" />
              <p className="truncate text-[11px] font-semibold text-slate-400">{story.album ?? "Momentos"} · {timeLabel(story)}</p>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => attempt(() => toggleHighlightedStory(story.id), on ? "Quitada de Destacados" : "Añadida a Destacados")}
                className={`flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${on ? "border-violet-500 bg-violet-600 text-white" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}
              >
                <Star className={`h-3.5 w-3.5 ${on ? "fill-current" : ""}`} /> {on ? "Destacada" : "Destacar"}
              </button>
            </li>
          );
        })}
      </ul>
    </CommunityModal>
  );
}

function HighlightEditorModal({ highlight, viewer, onClose }: {
  /** Absent while creating a new one. */
  highlight: ProfileHighlight | undefined;
  viewer: { name: string; avatar: string };
  onClose: () => void;
}) {
  const stories = listStoryArchive(viewer);
  const [title, setTitle] = useState(highlight?.title ?? "");
  const [storyIds, setStoryIds] = useState(highlight?.stories.map((story) => story.id) ?? []);
  const [coverId, setCoverId] = useState(highlight?.coverStory.id ?? "");
  const chosen = stories.filter((story) => storyIds.includes(story.id));
  const cover = chosen.find((story) => story.id === coverId) ?? chosen[0];

  const toggle = (id: string) => setStoryIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const input = { ...(highlight ? { id: highlight.id } : {}), title, storyIds, coverStoryId: cover?.id ?? "" };
    if (attempt(() => saveHighlight(input), "Destacado guardado")) onClose();
  };
  const remove = () => {
    if (highlight && attempt(() => deleteHighlight(highlight.id), "Destacado eliminado")) onClose();
  };

  return (
    <CommunityModal
      title={highlight ? "Editar destacado" : "Nuevo destacado"}
      description="Ponle nombre, elige historias y su portada"
      icon={<span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white ${BRAND_GRADIENT}`}><Star className="h-5 w-5" /></span>}
      closeOnBackdrop={false}
      onBack={onClose}
      onClose={onClose}
      footer={
        <>
          {highlight ? <button type="button" onClick={remove} className={secondaryButtonClass}><Trash2 className="h-4 w-4 text-rose-500" /> Eliminar</button> : null}
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form="community-highlight" disabled={!title.trim() || !chosen.length} className={primaryButtonClass}>Guardar</button>
        </>
      }
    >
      <form id="community-highlight" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass} htmlFor="highlight-title">Nombre</label>
          <input id="highlight-title" maxLength={24} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
        </div>
        <fieldset>
          <legend className={labelClass}>Historias</legend>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {stories.map((story) => {
              const on = storyIds.includes(story.id);
              return (
                <li key={story.id} className="space-y-1">
                  <button type="button" aria-pressed={on} aria-label={`Historia de ${story.album ?? "Momentos"}, ${timeLabel(story)}`} onClick={() => toggle(story.id)} className={`relative block w-full overflow-hidden rounded-2xl ring-2 transition ${on ? "ring-violet-500" : "ring-transparent hover:ring-violet-300"}`}>
                    <StoryMedia story={story} className="aspect-[3/4] w-full" />
                    {on ? <Check className="absolute right-1.5 top-1.5 h-5 w-5 rounded-full bg-violet-600 p-0.5 text-white" /> : null}
                  </button>
                  {on ? (
                    <button type="button" aria-pressed={cover?.id === story.id} onClick={() => setCoverId(story.id)} className={`w-full rounded-full border px-2 py-1 text-[10px] font-bold transition ${cover?.id === story.id ? "border-violet-500 bg-violet-600 text-white" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}>
                      {cover?.id === story.id ? "Portada" : "Usar de portada"}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </fieldset>
      </form>
    </CommunityModal>
  );
}

export function ProfileHighlights({ highlights, members, viewer, editable, onArchive }: {
  highlights: ProfileHighlight[];
  members: CommunityMember[];
  viewer: { name: string; avatar: string };
  editable: boolean;
  onArchive: () => void;
}) {
  const [viewing, setViewing] = useState<CommunityStory[] | null>(null);
  const [editing, setEditing] = useState<ProfileHighlight | "new" | null>(null);
  if (!highlights.length && !editable) return null;

  return (
    <section aria-label="Momentos Destacados" className="pf-bento-panel space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-slate-900 dark:text-white">Momentos Destacados</h2>
        {editable ? (
          <button type="button" onClick={onArchive} className={secondaryButtonClass}><Archive className="h-4 w-4" /> Archivo de Historias</button>
        ) : null}
      </div>
      <ul className="flex gap-3 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {highlights.map((highlight) => (
          <li key={highlight.id} className="relative shrink-0">
            <button type="button" onClick={() => setViewing(highlight.stories)} className="group relative block h-36 w-24 overflow-hidden rounded-2xl ring-2 ring-violet-400/50 transition hover:-translate-y-1 hover:ring-violet-500 motion-reduce:hover:translate-y-0">
              <StoryMedia story={highlight.coverStory} className="h-full w-full" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent px-2 pb-2 pt-8 text-left text-[11px] font-bold text-white">{highlight.title}</span>
            </button>
            {editable ? (
              <button type="button" aria-label={`Editar destacado ${highlight.title}`} onClick={() => setEditing(highlight)} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-slate-950/65 text-white transition hover:bg-violet-600">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </li>
        ))}
        {editable ? (
          <li className="min-w-24 flex-1">
            <button type="button" aria-haspopup="dialog" onClick={() => setEditing("new")} className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-violet-300/70 text-xs font-bold text-violet-600 transition hover:border-violet-500 hover:bg-violet-50 dark:border-violet-300/30 dark:text-violet-200 dark:hover:bg-violet-500/10">
              <Plus className="h-6 w-6" /> Nuevo destacado
            </button>
          </li>
        ) : null}
      </ul>
      {viewing ? <StoryViewerModal archived stories={viewing} members={members} startIndex={0} onClose={() => setViewing(null)} /> : null}
      {editing && editable ? <HighlightEditorModal highlight={editing === "new" ? undefined : editing} viewer={viewer} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}
