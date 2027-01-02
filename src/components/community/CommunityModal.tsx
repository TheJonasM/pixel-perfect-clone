import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { useModalLayer } from "./videoStore";

export function BackButton({ onClick, dark = false }: { onClick: () => void; dark?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group/back inline-flex h-9 shrink-0 items-center gap-1 rounded-full pl-2.5 pr-3.5 text-xs font-bold transition active:scale-95 ${dark
        ? "bg-white/10 text-white hover:bg-white/20"
        : "border border-slate-200/90 text-slate-600 hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-200"}`}
    >
      <ArrowLeft className="h-4 w-4 transition-transform group-hover/back:-translate-x-0.5" /> Volver
    </button>
  );
}

/** Three-zone community modal: header with back button, scrolling body, fixed footer. */
export function CommunityModal({ title, description, icon, subheader, scrollKey, closeOnBackdrop = true, onBack, onClose, footer, children }: {
  title: string;
  description: string;
  icon?: ReactNode;
  subheader?: ReactNode;
  /** Changing it scrolls the body back to the top. */
  scrollKey?: string;
  closeOnBackdrop?: boolean;
  /** Returns to the previous step; the back button closes the modal when absent. */
  onBack?: (() => void) | undefined;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const isTop = useModalLayer();
  const dialogRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [scrollKey]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !isTop()) return;
      event.preventDefault();
      closeRef.current();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [isTop]);

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="pf-rise relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.45)] outline-none dark:border-white/10 dark:bg-slate-900"
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6]" />
        <header className="shrink-0 space-y-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <BackButton onClick={onBack ?? onClose} />
            <button type="button" aria-label="Cerrar" data-tip="Cerrar" onClick={onClose} className="pf-tip pf-tip-end grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-white/[0.07] dark:hover:text-slate-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-start gap-3">
            {icon}
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
            </div>
          </div>
        </header>
        {subheader ? <div className="shrink-0 border-b border-slate-200/70 px-5 py-3 dark:border-white/10 sm:px-6">{subheader}</div> : null}
        <div ref={bodyRef} className="pf-thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200/70 px-5 py-3 dark:border-white/10 sm:px-6">
          {footer}
        </footer>
      </section>
    </div>,
    document.body,
  );
}
