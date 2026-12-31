import { useEffect, useState } from "react";
import { Globe, Music2, Plus, Users } from "lucide-react";
import { listPets } from "@/services/petsService";
import type { CommunityAudience, CommunityStory } from "@/types/community";
import { CreateStoryModal } from "./CreateStoryModal";
import { Avatar, BRAND_GRADIENT, Photo, StoryMedia, useMe } from "./shared";
import { StoryViewerModal } from "./StoryViewerModal";

const MODES = [
  { value: "community", label: "Comunidad", icon: Globe, ring: "bg-gradient-to-tr from-[#F43F5E] to-[#8B5CF6]" },
  { value: "friends", label: "Mis amigos", icon: Users, ring: "bg-gradient-to-tr from-emerald-500 to-teal-400" },
] as const;

const cardSize = "h-[178px] w-[114px] overflow-hidden rounded-2xl shadow-sm";

export function StoriesBar({ stories }: { stories: CommunityStory[] }) {
  const me = useMe();
  const [mode, setMode] = useState<CommunityAudience>("community");
  const [viewer, setViewer] = useState<{ ids: string[]; start: number } | null>(null);
  const [creating, setCreating] = useState(false);
  const [petPhoto, setPetPhoto] = useState("");

  useEffect(() => {
    listPets()
      .then((pets) => setPetPhoto(pets[0]?.photoUrl ?? ""))
      .catch((error: unknown) => console.error("No se pudo cargar la foto de tu mascota.", error));
  }, []);

  const visible = stories.filter((story) => story.audience === mode);
  const ring = MODES.find((item) => item.value === mode)!.ring;
  // Ids are captured on open so new or updated stories don't shift the viewer's position.
  const viewerStories = viewer ? viewer.ids.flatMap((id) => stories.find((story) => story.id === id) ?? []) : [];

  return (
    <section aria-label="Historias" className="pf-bento-panel p-4">
      <div className="mb-2 inline-flex rounded-full bg-slate-100/90 p-1 dark:bg-white/[0.06]">
        {MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={mode === item.value}
            onClick={() => setMode(item.value)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${mode === item.value ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
          >
            <item.icon className="h-3.5 w-3.5" /> {item.label}
          </button>
        ))}
      </div>

      <ul className="pf-thin-scroll flex gap-2.5 overflow-x-auto py-1.5">
        <li className="shrink-0">
          <button type="button" onClick={() => setCreating(true)} className={`group flex flex-col border border-slate-200/90 bg-white transition hover:-translate-y-1 hover:shadow-[0_14px_28px_-12px_rgba(139,92,246,0.75)] hover:ring-2 hover:ring-violet-400/70 active:scale-95 motion-reduce:hover:translate-y-0 dark:border-white/10 dark:bg-slate-900 ${cardSize}`}>
            <span className="block h-[65%] w-full overflow-hidden">
              <Photo src={me.avatar || petPhoto} alt="" className="h-full w-full transition duration-500 group-hover:scale-110 motion-reduce:transform-none" />
            </span>
            <span className="relative flex w-full flex-1 items-end justify-center pb-2.5">
              <span className={`absolute -top-4 left-1/2 grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full border-[3px] border-white text-white dark:border-slate-900 ${BRAND_GRADIENT}`}>
                <Plus className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">Agregar historia</span>
            </span>
          </button>
        </li>
        {visible.map((story, index) => (
          <li key={story.id} className="shrink-0">
            <button
              type="button"
              aria-label={`Ver historia de ${story.authorName}${story.kind === "urgent_search" ? " (búsqueda urgente)" : ""}`}
              onClick={() => setViewer({ ids: visible.map((item) => item.id), start: index })}
              className={`group relative block bg-slate-900 text-left transition hover:-translate-y-1 hover:shadow-[0_14px_28px_-12px_rgba(139,92,246,0.75)] hover:ring-2 hover:ring-violet-400/70 active:scale-95 motion-reduce:hover:translate-y-0 ${cardSize}`}
            >
              <span className="absolute inset-0 transition duration-500 group-hover:scale-105 motion-reduce:transform-none">
                <StoryMedia story={story} className="h-full w-full text-xs" />
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/20" />
              <span className={`absolute left-2 top-2 rounded-full p-[3px] ${story.viewed ? "bg-slate-300 dark:bg-slate-600" : ring}`}>
                <Avatar src={story.authorAvatar} name={story.authorName} className="h-8 w-8 ring-2 ring-white dark:ring-slate-900" />
              </span>
              {story.kind === "urgent_search" ? (
                <span className="absolute right-1.5 top-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[8px] font-extrabold tracking-wide text-white">URGENTE</span>
              ) : story.musicTrack ? (
                <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-slate-950/60 text-white backdrop-blur">
                  <Music2 className="h-3 w-3" />
                </span>
              ) : null}
              <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[11px] font-bold leading-tight text-white">{story.authorName}</span>
            </button>
          </li>
        ))}
      </ul>

      {viewer && viewerStories.length ? (
        <StoryViewerModal stories={viewerStories} startIndex={viewer.start} onClose={() => setViewer(null)} />
      ) : null}
      {creating ? <CreateStoryModal onClose={() => setCreating(false)} onCreated={setMode} /> : null}
    </section>
  );
}
