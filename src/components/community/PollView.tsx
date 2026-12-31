import { Check } from "lucide-react";
import type { CommunityPoll, PollBarStyle, PollTheme } from "@/types/community";

export const POLL_THEMES: {
  value: PollTheme;
  label: string;
  box: string;
  title: string;
  option: string;
  gradient: string;
  tint: string;
  glow: string;
}[] = [
  {
    value: "pawfinds", label: "PawFinds",
    box: "border-violet-200/90 bg-gradient-to-br from-rose-50 to-violet-50 dark:border-violet-300/20 dark:from-rose-500/10 dark:to-violet-500/10",
    title: "text-slate-900 dark:text-white",
    option: "border-violet-200/90 bg-white/80 text-slate-800 enabled:hover:border-violet-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100",
    gradient: "from-[#F43F5E] to-[#8B5CF6]", tint: "opacity-25 dark:opacity-40", glow: "shadow-[0_0_12px_rgba(217,70,239,0.75)]",
  },
  {
    value: "sunset", label: "Atardecer",
    box: "border-orange-200/90 bg-gradient-to-br from-orange-50 to-pink-50 dark:border-orange-300/20 dark:from-orange-500/10 dark:to-pink-500/10",
    title: "text-slate-900 dark:text-white",
    option: "border-orange-200/90 bg-white/80 text-slate-800 enabled:hover:border-orange-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100",
    gradient: "from-orange-500 to-pink-500", tint: "opacity-25 dark:opacity-40", glow: "shadow-[0_0_12px_rgba(249,115,22,0.75)]",
  },
  {
    value: "forest", label: "Bosque",
    box: "border-emerald-200/90 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-300/20 dark:from-emerald-500/10 dark:to-teal-500/10",
    title: "text-slate-900 dark:text-white",
    option: "border-emerald-200/90 bg-white/80 text-slate-800 enabled:hover:border-emerald-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100",
    gradient: "from-emerald-500 to-teal-400", tint: "opacity-25 dark:opacity-40", glow: "shadow-[0_0_12px_rgba(16,185,129,0.75)]",
  },
  {
    value: "night", label: "Noche",
    box: "border-slate-700 bg-gradient-to-br from-slate-900 to-slate-800 dark:border-white/10",
    title: "text-white",
    option: "border-white/15 bg-white/[0.06] text-slate-100 enabled:hover:border-indigo-300",
    gradient: "from-indigo-500 to-slate-400", tint: "opacity-60", glow: "shadow-[0_0_12px_rgba(129,140,248,0.9)]",
  },
];

export const BAR_STYLES: { value: PollBarStyle; label: string }[] = [
  { value: "rounded", label: "Barras redondeadas" },
  { value: "cards", label: "Tarjetas divididas" },
  { value: "glow", label: "Barras con brillo degradado" },
];

export function PollView({ poll, preview = false, onVote }: { poll: CommunityPoll; preview?: boolean; onVote?: (optionId: string) => void }) {
  const theme = POLL_THEMES.find((item) => item.value === (poll.theme ?? "pawfinds"))!;
  const barStyle = poll.barStyle ?? "rounded";
  const voted = poll.userVotedOptionId;
  const total = poll.options.reduce((sum, option) => sum + option.votes, 0);
  const night = theme.value === "night";

  return (
    <fieldset className={`min-w-0 space-y-2 rounded-2xl border p-3 ${theme.box}`}>
      <legend className="sr-only">{poll.question}</legend>
      <p aria-hidden="true" className={`break-words text-sm font-bold ${theme.title}`}>{poll.question}</p>
      <div className={barStyle === "cards" ? "grid grid-cols-2 gap-2" : "space-y-2"}>
        {poll.options.map((option) => {
          const percent = voted && total ? Math.round((option.votes / total) * 100) : 0;
          const mine = voted === option.id;
          const label = (
            <span className="relative flex min-w-0 items-center gap-1.5">
              <span className="min-w-0 break-words">{option.label}</span>
              {mine ? <Check className="h-4 w-4 shrink-0" /> : null}
            </span>
          );
          const value = voted ? <span className={`relative ${barStyle === "cards" ? "text-2xl font-extrabold" : "text-xs"}`}>{percent}%</span> : null;
          const shape = barStyle === "cards"
            ? "min-h-24 flex-col items-start justify-between rounded-2xl p-3"
            : barStyle === "glow"
              ? "flex-col gap-2 rounded-xl px-3 py-2.5"
              : "items-center justify-between gap-3 rounded-full px-4 py-2.5";
          return (
            <button
              key={option.id}
              type="button"
              disabled={preview || Boolean(voted)}
              aria-pressed={mine}
              onClick={() => onVote?.(option.id)}
              className={`relative flex w-full overflow-hidden border text-left text-sm font-semibold transition active:scale-[0.98] disabled:cursor-default ${shape} ${theme.option} ${mine ? "ring-2 ring-current" : ""}`}
            >
              {barStyle === "rounded" ? (
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 bg-gradient-to-r transition-[width] duration-700 ease-out motion-reduce:transition-none ${theme.gradient} ${theme.tint}`} style={{ width: `${percent}%` }} />
              ) : null}
              {barStyle === "cards" ? (
                <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 bg-gradient-to-t transition-[height] duration-700 ease-out motion-reduce:transition-none ${theme.gradient} ${theme.tint}`} style={{ height: `${percent}%` }} />
              ) : null}
              {barStyle === "glow" ? (
                <>
                  <span className="flex w-full items-center justify-between gap-3">{label}{value}</span>
                  <span aria-hidden="true" className={`block h-2 w-full rounded-full ${night ? "bg-white/10" : "bg-slate-900/10 dark:bg-white/10"}`}>
                    <span className={`block h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out motion-reduce:transition-none ${theme.gradient} ${percent ? theme.glow : ""}`} style={{ width: `${percent}%` }} />
                  </span>
                </>
              ) : (
                <>{label}{value}</>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-400">{preview ? "Vista previa con votos de ejemplo" : `${total} votos${voted ? " · Ya votaste" : ""}`}</p>
    </fieldset>
  );
}
