import { Link } from "@tanstack/react-router";
import { Archive, Eye, HelpCircle, Radio } from "lucide-react";
import { secondaryButtonClass } from "@/components/pets/ui";
import { getCreatorAnalytics, savePublicProfileEdits } from "@/services/communityService";
import type { CreatorAnalytics, ProfileVisibility } from "@/types/community";
import { attempt } from "./shared";

const VISIBILITY: { value: ProfileVisibility; label: string }[] = [
  { value: "community", label: "Toda la comunidad" },
  { value: "friends", label: "Solo mi Manada" },
];

const HELP = [
  ["¿Quién ve mi perfil?", "Según la visibilidad que elijas. Tu correo y teléfono nunca se muestran."],
  ["¿Cómo destaco una historia?", "Abre el Archivo de Historias y toca Destacar."],
  ["¿Cómo fijo una publicación?", "En el menú ••• de tu publicación elige Fijar en mi perfil."],
];

const number = (value: number) => value.toLocaleString("es-CO");

/** One series, so the title names it and no legend is needed. */
function ReachChart({ data }: { data: CreatorAnalytics["weeklyReach"] }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <figure className="space-y-2">
      <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">Alcance semanal (personas, demo)</figcaption>
      <div className="flex h-32 items-stretch gap-0.5 border-b border-slate-200 dark:border-white/10">
        {data.map((item) => (
          <span key={item.day} tabIndex={0} aria-label={`${item.day}: ${number(item.value)} personas`} data-tip={`${item.day}: ${number(item.value)}`} className="pf-tip pf-tip-top group flex flex-1 flex-col items-center justify-end gap-1">
            {item.value === max ? <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{number(item.value)}</span> : null}
            <span className="w-full max-w-6 rounded-t bg-violet-500 group-hover:bg-violet-600 dark:group-hover:bg-violet-400" style={{ height: `${(item.value / max) * 80}%` }} />
          </span>
        ))}
      </div>
      <div aria-hidden="true" className="flex gap-0.5 text-center text-[10px] font-semibold text-slate-400">
        {data.map((item) => <span key={item.day} className="flex-1">{item.day}</span>)}
      </div>
    </figure>
  );
}

export function CreatorPanel({ visibility, onArchive, onStatus, onVisitor }: {
  visibility: ProfileVisibility;
  onArchive: () => void;
  onStatus: () => void;
  onVisitor: () => void;
}) {
  const stats = getCreatorAnalytics();
  const tiles = [
    { label: "Vistas por Short", value: stats.shortViews },
    { label: "Vistas por Historia", value: stats.storyViews },
    { label: "Vistas por publicación promocionada", value: stats.promotedViews },
  ];
  const heading = "text-sm font-bold text-slate-900 dark:text-white";

  return (
    <div className="space-y-5">
      <section aria-label="Análisis" className="pf-bento-panel space-y-4 p-4">
        <h2 className={heading}>Análisis · promedios</h2>
        <dl className="grid gap-2 sm:grid-cols-3">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex flex-col-reverse justify-end rounded-2xl border border-slate-200/80 p-3 dark:border-white/10">
              <dt className="text-[11px] font-semibold text-slate-400">{tile.label}</dt>
              <dd className="text-2xl font-extrabold text-slate-900 dark:text-white">{number(tile.value)}</dd>
            </div>
          ))}
        </dl>
        {stats.promotedViews ? null : <p className="text-[11px] text-slate-400">Aún no has promocionado publicaciones.</p>}
        <ReachChart data={stats.weeklyReach} />
      </section>

      <section aria-label="Herramientas y configuración social" className="pf-bento-panel space-y-4 p-4">
        <h2 className={heading}>Herramientas y configuración social</h2>
        <div role="group" aria-label="Visibilidad del perfil social" className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Visibilidad</span>
          {VISIBILITY.map((option) => (
            <button key={option.value} type="button" aria-pressed={visibility === option.value} onClick={() => attempt(() => savePublicProfileEdits({ visibility: option.value }), "Visibilidad actualizada")} className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${visibility === option.value ? "border-violet-500 bg-violet-600 text-white" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}>
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onArchive} className={secondaryButtonClass}><Archive className="h-4 w-4" /> Archivo de Historias</button>
          <button type="button" onClick={onStatus} className={secondaryButtonClass}><Radio className="h-4 w-4" /> Estado pet-friendly</button>
          <button type="button" onClick={onVisitor} className={secondaryButtonClass}><Eye className="h-4 w-4" /> Ver como visitante</button>
        </div>
      </section>

      <section aria-label="Ayuda" className="pf-bento-panel space-y-3 p-4">
        <h2 className={`flex items-center gap-2 ${heading}`}><HelpCircle className="h-4 w-4 text-violet-500" /> Ayuda rápida</h2>
        <dl className="space-y-2">
          {HELP.map(([question, answer]) => (
            <div key={question}>
              <dt className="text-xs font-bold text-slate-700 dark:text-slate-200">{question}</dt>
              <dd className="text-xs text-slate-500 dark:text-slate-400">{answer}</dd>
            </div>
          ))}
        </dl>
        <Link to="/community" className="inline-block text-xs font-bold text-violet-600 hover:underline dark:text-violet-300">Volver al feed de Comunidad</Link>
      </section>
    </div>
  );
}
