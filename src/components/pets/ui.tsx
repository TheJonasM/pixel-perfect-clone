import type { ReactNode } from "react";
import { toast } from "sonner";

export const cardClass =
  "relative overflow-hidden rounded-3xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-[2px] border border-slate-200/80 dark:border-white/10 ring-1 ring-inset ring-white/80 dark:ring-white/[0.04] shadow-[0_10px_30px_-8px_rgba(15,23,42,0.08)] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.45)] transition-all duration-200 hover:border-violet-300/70 dark:hover:border-violet-400/30";
export const inputClass =
  "w-full rounded-2xl bg-slate-50/85 dark:bg-white/[0.04] border border-slate-200/95 dark:border-white/12 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 hover:border-violet-300 dark:hover:border-violet-400/40 focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-400 transition-all";
export const labelClass = "mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300";
export const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-500/20 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60";
export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200/90 dark:border-white/10 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-100/80 dark:hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60";

export function CardLine() {
  return <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E]/45 via-[#8B5CF6]/45 to-transparent" />;
}

export function Card({ title, icon, description, children, className = "" }: {
  title: string;
  icon: ReactNode;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`pf-bento-panel min-w-0 p-5 sm:p-6 ${className}`}>
      <CardLine />
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-violet-50 text-violet-600 dark:from-rose-400/10 dark:to-violet-400/10 dark:text-violet-200">{icon}</span>
        <div className="min-w-0">
          <h2 className="font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
          {description ? <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

export function FormField({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return <div className="min-w-0"><label className={labelClass} htmlFor={htmlFor}>{label}</label>{children}</div>;
}

export function PillGroup<T extends string | number>({ label, value, choices, onChange }: {
  label: string;
  value: T;
  choices: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            aria-pressed={value === choice.value}
            onClick={() => onChange(choice.value)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm transition-all duration-200 motion-safe:hover:-translate-y-0.5 ${
              value === choice.value
                ? "border-slate-900 bg-slate-900 text-white dark:border-violet-300/50 dark:bg-violet-500/25 dark:text-violet-100"
                : "border-slate-200/95 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50/60 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-violet-400/40"
            }`}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Runs a persistence action and surfaces its result; resolves to false on failure. */
export async function persist(action: () => Promise<unknown>, success?: string): Promise<boolean> {
  try {
    await action();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    console.error("No se pudieron guardar los cambios de la mascota.", error);
    toast.error(error instanceof Error ? error.message : "No se pudieron guardar los cambios.");
    return false;
  }
}
