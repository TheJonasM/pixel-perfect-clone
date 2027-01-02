import { Play, Plus } from "lucide-react";
import type { CommunityMember, CommunityShort } from "@/types/community";
import { authorProfile, Photo, useMe } from "./shared";

const compact = new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 });

export function ShortCard({ short, members, onOpen }: {
  short: CommunityShort;
  members: CommunityMember[];
  onOpen: (id: string) => void;
}) {
  const me = useMe();
  const author = authorProfile(short.authorId, members, me);

  return (
    <button type="button" aria-label={`Ver Short: ${short.title}, de ${author.name}`} onClick={() => onOpen(short.id)} className="group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-slate-950 text-left">
      {short.thumbnailUrl ? (
        <Photo src={short.thumbnailUrl} alt="" className="h-full w-full transition duration-500 group-hover:scale-105 motion-reduce:transform-none" />
      ) : (
        <video src={`${short.mediaUrl}#t=1`} muted playsInline preload="metadata" tabIndex={-1} className="h-full w-full object-cover" />
      )}
      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-white">
        <Play className="h-2.5 w-2.5 fill-current" /> {compact.format(short.views)}
      </span>
      <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-slate-950/90 to-transparent p-2.5 pt-8 text-white">
        <span className="line-clamp-2 block text-xs font-bold leading-snug">{short.title}</span>
        <span className="block truncate text-[11px] text-white/75">{author.name}</span>
      </span>
    </button>
  );
}

/** Full gallery on the feed's Shorts tab. */
export function ShortsShelf({ shorts, members, onOpen, onCreate }: {
  shorts: CommunityShort[];
  members: CommunityMember[];
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <section aria-label="PawFinds Shorts" className="pf-bento-panel space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <span className="grid h-7 w-7 place-items-center rounded-xl bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] text-white"><Play className="h-3.5 w-3.5 fill-current" /></span>
          PawFinds Shorts
        </h2>
        <button type="button" onClick={onCreate} className="inline-flex items-center gap-1 rounded-full border border-violet-200 px-3 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-50 dark:border-violet-300/25 dark:text-violet-200 dark:hover:bg-violet-500/15">
          <Plus className="h-3.5 w-3.5" /> Crear Short
        </button>
      </div>

      {shorts.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shorts.map((short) => (
            <li key={short.id}>
              <ShortCard short={short} members={members} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-400">Aún no hay Shorts para mostrar. Crea el primero.</p>
      )}
    </section>
  );
}
