import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, CircleDashed, Clapperboard, Globe, Music2, Plus, Users } from "lucide-react";
import { listPets } from "@/services/petsService";
import type { CommunityAudience, CommunityMember, CommunityShort, CommunityStory } from "@/types/community";
import { CreateStoryModal } from "./CreateStoryModal";
import { Avatar, BRAND_GRADIENT, Photo, StoryMedia, useMe } from "./shared";
import { ShortCard } from "./ShortsShelf";
import { StoryViewerModal } from "./StoryViewerModal";
import { prefersReducedMotion } from "./videoStore";

const MODES = [
  { value: "community", label: "Comunidad", icon: Globe, ring: "bg-gradient-to-tr from-[#F43F5E] to-[#8B5CF6]" },
  { value: "friends", label: "Mis amigos", icon: Users, ring: "bg-gradient-to-tr from-emerald-500 to-teal-400" },
] as const;

const VIEWS = [
  { value: "stories", label: "Historias", icon: CircleDashed },
  { value: "shorts", label: "Shorts", icon: Clapperboard },
] as const;

const cardSize = "h-[200px] w-full overflow-hidden rounded-2xl shadow-sm";
/** Three cards fill the row on phones, five from tablets up. */
const slideClass = "shrink-0 basis-[calc((100%-1.25rem)/3)] snap-start sm:basis-[calc((100%-2.5rem)/5)]";
const arrowClass = "absolute top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-slate-200/90 bg-white text-slate-700 shadow-lg transition hover:scale-110 motion-reduce:hover:scale-100 dark:border-white/15 dark:bg-slate-800 dark:text-white";

function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ back: false, next: false });

  const measure = () => {
    const list = ref.current;
    if (!list) return;
    const back = list.scrollLeft > 2;
    const next = list.scrollLeft + list.clientWidth < list.scrollWidth - 2;
    setEdges((current) => (current.back === back && current.next === next ? current : { back, next }));
  };

  // Runs after every render, since the number of cards can change.
  useEffect(measure);
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const move = (direction: number) => {
    const list = ref.current;
    list?.scrollBy({ left: direction * (list.clientWidth + 10), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div className="relative">
      <ul ref={ref} aria-label={label} onScroll={measure} className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </ul>
      {edges.back ? (
        <button type="button" aria-label="Anteriores" onClick={() => move(-1)} className={`-left-2 ${arrowClass}`}>
          <ChevronLeft className="h-5 w-5" />
        </button>
      ) : null}
      {edges.next ? (
        <button type="button" aria-label="Siguientes" onClick={() => move(1)} className={`-right-2 ${arrowClass}`}>
          <ChevronRight className="h-5 w-5" />
        </button>
      ) : null}
    </div>
  );
}

export function StoriesBar({ stories, shorts, members, onOpenShort, onCreateShort }: {
  stories: CommunityStory[];
  shorts: CommunityShort[];
  members: CommunityMember[];
  onOpenShort: (id: string) => void;
  onCreateShort: () => void;
}) {
  const me = useMe();
  const [view, setView] = useState<"stories" | "shorts">("stories");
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
    <section aria-label="Historias y Shorts" className="pf-bento-panel p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Tipo de contenido" className="flex gap-1">
          {VIEWS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={view === item.value}
              onClick={() => setView(item.value)}
              className={`inline-flex items-center gap-1.5 border-b-[3px] px-3 py-1.5 text-sm font-bold transition ${view === item.value ? "border-violet-500 text-slate-900 dark:text-white" : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
            >
              <item.icon className="h-4 w-4" /> {item.label}
            </button>
          ))}
        </div>
        {view === "stories" ? (
          <div className="inline-flex rounded-full bg-slate-100/90 p-1 dark:bg-white/[0.06]">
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
        ) : (
          <button type="button" onClick={onCreateShort} className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-white transition active:scale-95 ${BRAND_GRADIENT}`}>
            <Plus className="h-3.5 w-3.5" /> Crear Short
          </button>
        )}
      </div>

      {view === "shorts" ? (
        shorts.length ? (
          <Carousel key="shorts" label="Shorts">
            {shorts.map((short) => (
              <li key={short.id} className={slideClass}>
                <ShortCard short={short} members={members} onOpen={onOpenShort} />
              </li>
            ))}
          </Carousel>
        ) : (
          <p className="py-6 text-center text-xs text-slate-400">Aún no hay Shorts para mostrar. Crea el primero.</p>
        )
      ) : (
        <Carousel key={mode} label="Historias">
          <li className={slideClass}>
            <button type="button" onClick={() => setCreating(true)} className={`group flex flex-col border border-slate-200/90 bg-white transition hover:-translate-y-1 hover:shadow-[0_14px_28px_-12px_rgba(139,92,246,0.75)] hover:ring-2 hover:ring-violet-400/70 active:scale-95 motion-reduce:hover:translate-y-0 dark:border-white/10 dark:bg-slate-900 ${cardSize}`}>
              <span className="block h-[65%] w-full overflow-hidden">
                <Photo src={me.avatar || petPhoto} alt="" className="h-full w-full transition duration-500 group-hover:scale-110 motion-reduce:transform-none" />
              </span>
              <span className="relative flex w-full flex-1 items-end justify-center pb-2.5">
                <span className={`absolute -top-4 left-1/2 grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full border-[3px] border-white text-white dark:border-slate-900 ${BRAND_GRADIENT}`}>
                  <Plus className="h-4 w-4" />
                </span>
                <span className="text-center text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-100">Agregar historia</span>
              </span>
            </button>
          </li>
          {visible.map((story, index) => (
            <li key={story.id} className={slideClass}>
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
        </Carousel>
      )}

      {viewer && viewerStories.length ? (
        <StoryViewerModal stories={viewerStories} members={members} startIndex={viewer.start} onClose={() => setViewer(null)} />
      ) : null}
      {creating ? <CreateStoryModal onClose={() => setCreating(false)} onCreated={setMode} /> : null}
    </section>
  );
}
