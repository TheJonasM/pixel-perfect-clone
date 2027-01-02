import { useEffect, useRef, useState } from "react";
import { playReactionSound } from "@/lib/communitySounds";
import type { ReactionType } from "@/types/community";
import { REACTION_TYPES, ReactionBadge, ReactionGlyph, REACTIONS, useDismiss } from "./shared";

/** Hover (or tap) reveals the four PawFinds reactions; a click toggles the current one. */
export function ReactionPicker({ value, onReact, compact = false, stack }: {
  value: ReactionType | undefined;
  /** Returns false when the reaction could not be saved. */
  onReact: (type: ReactionType) => boolean;
  compact?: boolean;
  /** Round button with its counter, for the vertical bar of Shorts. */
  stack?: { count: number } | undefined;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const pointer = useRef("mouse");
  useDismiss(open, () => setOpen(false), ref);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const schedule = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), delay);
  };
  const react = (type: ReactionType) => {
    window.clearTimeout(timer.current);
    if (onReact(type) && value !== type) playReactionSound(type);
    setOpen(false);
  };
  const current = value ? REACTIONS[value] : null;
  const trigger = stack
    ? "flex flex-col items-center gap-1 text-[11px] font-bold text-white"
    : compact
    ? "rounded-full px-1.5 py-0.5 text-[11px] font-bold hover:underline"
    : `pf-tip inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${current ? "bg-slate-100 dark:bg-white/[0.07]" : "hover:bg-slate-100 dark:hover:bg-white/[0.06]"}`;

  return (
    <div
      ref={ref}
      className="relative"
      onPointerEnter={(event) => { if (event.pointerType !== "touch") schedule(true, compact ? 300 : 150); }}
      onPointerLeave={(event) => { if (event.pointerType !== "touch") schedule(false, 300); }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={current ? `Tu reacción: ${current.label}` : "Reaccionar"}
        {...(compact || stack ? {} : { "data-tip": "Reaccionar" })}
        onPointerDown={(event) => { pointer.current = event.pointerType; }}
        onClick={(event) => {
          // Keyboard and touch open the tray; a mouse click reacts directly.
          if (event.detail === 0 || pointer.current === "touch") return setOpen((next) => !next);
          return react(value ?? "love");
        }}
        className={`${trigger} ${current || stack ? "" : "text-slate-500 dark:text-slate-400"}`}
        {...(current && !stack ? { style: { color: current.color } } : {})}
      >
        {stack ? (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-slate-950/60 ring-1 ring-white/20">
              {value ? <ReactionBadge type={value} className="h-8 w-8" /> : <ReactionGlyph type="love" className="h-5 w-5" />}
            </span>
            {stack.count}
          </>
        ) : (
          <>
            {compact ? null : <ReactionGlyph key={value ?? "none"} type={value ?? "love"} active={Boolean(current)} />}
            {current?.label ?? "Reaccionar"}
          </>
        )}
      </button>
      {open ? (
        <div className={`absolute z-30 ${stack ? "right-full top-0 pr-2" : `bottom-full pb-2 ${compact ? "-left-8" : "left-0"}`}`}>
          <div role="group" aria-label="Elegir reacción" className="pf-rise flex gap-2 rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-800">
            {REACTION_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-label={REACTIONS[type].label}
                aria-pressed={value === type}
                onClick={() => react(type)}
                className={`group/reaction pf-bounce relative rounded-full ${value === type ? "ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-800" : ""}`}
              >
                <span aria-hidden="true" className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-opacity group-hover/reaction:opacity-100 group-focus-visible/reaction:opacity-100 dark:bg-white dark:text-slate-900">
                  {REACTIONS[type].label}
                </span>
                <ReactionBadge type={type} className={compact ? "h-7 w-7" : "h-9 w-9"} />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
