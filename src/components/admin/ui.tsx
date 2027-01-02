import { Check, ChevronDown, Info, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Severity } from "@/types/admin";

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

const dateTime = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const formatDate = (iso: string) => dateTime.format(new Date(iso));

/** "en 3 h" o "vencido hace 20 min". */
export function formatDue(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  const size = Math.abs(minutes);
  const text = size < 60 ? `${size} min` : size < 1440 ? `${Math.round(size / 60)} h` : `${Math.round(size / 1440)} d`;
  return minutes >= 0 ? `en ${text}` : `vencido hace ${text}`;
}

export const inputClass = "w-full rounded-lg border border-ops-line bg-ops-bg px-3 py-2 text-sm text-ops-text placeholder:text-ops-muted";

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-xl border border-ops-line bg-ops-card", className)}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ops-line px-4 py-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ops-muted">{title}</h2>
          {actions}
        </header>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

const SEVERITY: Record<Severity, { label: string; tone: string }> = {
  P1: { label: "P1 Crítico", tone: "border-ops-p1/40 text-ops-p1 bg-ops-p1/10" },
  P2: { label: "P2 Alto", tone: "border-ops-p2/40 text-ops-p2 bg-ops-p2/10" },
  P3: { label: "P3 Medio", tone: "border-ops-p3/40 text-ops-p3 bg-ops-p3/10" },
  OK: { label: "OK", tone: "border-ops-ok/40 text-ops-ok bg-ops-ok/10" },
};

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-semibold", tone ?? "border-ops-line text-ops-muted")}>
      {children}
    </span>
  );
}

export const SeverityBadge = ({ severity }: { severity: Severity }) => <Badge tone={SEVERITY[severity].tone}>{SEVERITY[severity].label}</Badge>;

const VARIANTS = {
  primary: "border-transparent bg-ops-solid text-ops-on-solid hover:opacity-90",
  ghost: "border-ops-line text-ops-text hover:bg-ops-raised",
  danger: "border-ops-p1/40 text-ops-p1 hover:bg-ops-p1/10",
};

export function Button({ variant = "ghost", className, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type={type}
      className={cx("inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:pointer-events-none disabled:opacity-40", VARIANTS[variant], className)}
      {...props}
    />
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (value: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-lg border border-ops-line bg-ops-bg p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx("rounded-md px-2.5 py-1 text-xs font-semibold transition", option.value === value ? "bg-ops-raised text-ops-accent" : "text-ops-muted hover:text-ops-text")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({ value, options, onChange, label, placeholder = "Elegir…", className, disabled }: {
  value: T | ""; options: { value: T; label: string }[]; onChange: (value: T) => void; label: string;
  placeholder?: string; className?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  useEffect(() => {
    if (!open) return;
    const option = (selector: string) => root.current?.querySelector<HTMLButtonElement>(selector);
    (option('[aria-selected="true"]') ?? option('[role="option"]'))?.focus();
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  const move = (step: number) => {
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    items[(items.indexOf(document.activeElement as HTMLButtonElement) + step + items.length) % items.length]?.focus();
  };
  return (
    <div
      ref={root}
      className={cx("relative", className)}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Escape") { event.stopPropagation(); setOpen(false); }
        if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
        if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
      }}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-ops-line bg-ops-bg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
      >
        <span className="truncate">{options.find((option) => option.value === value)?.label ?? placeholder}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ops-muted" />
      </button>
      {open ? (
        <ul id={listId} role="listbox" aria-label={label} className="absolute right-0 z-40 mt-1 max-h-64 min-w-full overflow-y-auto rounded-lg border border-ops-line bg-ops-raised p-1 shadow-xl">
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                onClick={() => { onChange(option.value); setOpen(false); }}
                className="flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-ops-card"
              >
                {option.label}
                {option.value === value ? <Check className="h-3.5 w-3.5 text-ops-accent" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 text-left text-sm">
      <span>{label}</span>
      <span className={cx("relative h-5 w-9 shrink-0 rounded-full border border-ops-line transition", checked ? "bg-ops-solid" : "bg-ops-bg")}>
        <span className={cx("absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all", checked ? "left-[18px] bg-ops-on-solid" : "left-0.5 bg-ops-muted")} />
      </span>
    </button>
  );
}

export function Tip({ text }: { text: ReactNode }) {
  return (
    <span className="ops-tip relative inline-flex">
      <button type="button" aria-label="Fórmula y fuente" className="rounded text-ops-muted hover:text-ops-accent">
        <Info className="h-3.5 w-3.5" />
      </button>
      <span role="tooltip" className="ops-tip-body font-normal normal-case tracking-normal">{text}</span>
    </span>
  );
}

export function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => [(index / (values.length - 1)) * 116 + 2, 30 - ((value - min) / range) * 26] as const);
  const [lastX, lastY] = points[points.length - 1]!;
  return (
    <svg viewBox="0 0 120 34" role="img" aria-label={`Tendencia de ${label}: de ${values[0]} a ${values[values.length - 1]}`} className="h-9 w-28 shrink-0 text-ops-accent">
      <polyline points={points.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r="3" fill="currentColor" />
    </svg>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-sm text-ops-muted">{children}</p>;

/** Capa común de modales y drawers: portal, Escape, foco y bloqueo de scroll. */
function Layer({ title, onClose, children, side }: { title: ReactNode; onClose: () => void; children: ReactNode; side: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Se lee antes de que un autoFocus interno mueva el foco.
  const [previous] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll(".ops-layer");
      if (event.key === "Escape" && layers[layers.length - 1]?.contains(panel.current)) close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [previous]);
  return createPortal(
    <div className={cx("ops-layer fixed inset-0 z-[1300] flex bg-black/60", side ? "justify-end" : "items-start justify-center overflow-y-auto p-4 pt-[10vh]")} onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cx("flex flex-col border-ops-line bg-ops-card outline-none", side ? "h-full w-full max-w-xl border-l" : "w-full max-w-lg rounded-xl border shadow-2xl")}
      >
        <header className="flex items-center justify-between gap-3 border-b border-ops-line px-4 py-3">
          {side ? <Button onClick={onClose}>← Volver</Button> : null}
          <h2 className="min-w-0 flex-1 truncate text-sm font-bold">{title}</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded-md p-1 text-ops-muted hover:text-ops-text"><X className="h-4 w-4" /></button>
        </header>
        <div className={cx("space-y-4 p-4", side && "min-h-0 flex-1 overflow-y-auto")}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export const Drawer = (props: { title: ReactNode; onClose: () => void; children: ReactNode }) => <Layer {...props} side />;
export const Modal = (props: { title: ReactNode; onClose: () => void; children: ReactNode }) => <Layer {...props} side={false} />;

/** Acción que exige un motivo escrito antes de confirmarse. */
export function ReasonModal({ title, label, confirm, onClose, onConfirm }: {
  title: string; label: string; confirm: string; onClose: () => void; onConfirm: (reason: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState("");
  return (
    <Modal title={title} onClose={onClose}>
      <label className="block space-y-1.5 text-xs font-semibold text-ops-muted">
        {label}
        <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className={cx(inputClass, "resize-none font-normal")} />
      </label>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="primary" disabled={!reason.trim()} onClick={async () => { if (await onConfirm(reason)) onClose(); }}>{confirm}</Button>
      </div>
    </Modal>
  );
}
