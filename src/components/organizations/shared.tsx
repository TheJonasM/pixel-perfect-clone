import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  BadgeCheck,
  House,
  Scissors,
  ShoppingBag,
  Siren,
  Stethoscope,
  Tent,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Organization, OrganizationCategory } from "@/types/organizations";

export const CATEGORY_META: Record<OrganizationCategory, { label: string; icon: LucideIcon }> = {
  veterinary: { label: "Veterinaria", icon: Stethoscope },
  emergency_24h: { label: "Urgencias 24h", icon: Siren },
  shelter: { label: "Refugio", icon: House },
  grooming: { label: "Peluquería", icon: Scissors },
  daycare: { label: "Guardería", icon: Tent },
  pet_shop: { label: "Tienda", icon: ShoppingBag },
};

export type AccentKey = "emergency" | "veterinary" | "safe_point" | "shelter" | "grooming" | "daycare" | "pet_shop";

export const ACCENTS: Record<AccentKey, string> = {
  emergency: "#E11D48",
  veterinary: "#4F46E5",
  safe_point: "#7C3AED",
  shelter: "#059669",
  grooming: "#DB2777",
  daycare: "#D97706",
  pet_shop: "#0284C7",
};

export const CATEGORY_ACCENT: Record<OrganizationCategory, AccentKey> = {
  veterinary: "veterinary",
  emergency_24h: "emergency",
  shelter: "shelter",
  grooming: "grooming",
  daycare: "daycare",
  pet_shop: "pet_shop",
};

/** Accent of a card or pin: violet under the safe point filter, coral for 24h care, else the category. */
export function orgAccent(org: Organization, safePointView: boolean): AccentKey {
  if (safePointView) return "safe_point";
  return org.is24h ? "emergency" : CATEGORY_ACCENT[org.category];
}

/** Feeds the `pf-accent-*` classes. */
export const accentStyle = (accent: AccentKey) => ({ "--pf-accent": ACCENTS[accent] }) as CSSProperties;

export const openStatus = (org: Organization) =>
  org.is24h ? "Abierto 24h" : org.isOpenNow ? "Abierto ahora" : "Cerrado ahora";

/** Title with the verified seal. The tooltip is anchored to the whole title so it is never clipped. */
export function VerifiedTitle({ as: Tag, name, verified, placement = "top", className = "" }: {
  as: "h2" | "h3";
  name: string;
  verified: boolean;
  placement?: "top" | "bottom";
  className?: string;
}) {
  return (
    <Tag className={`relative ${className}`}>
      {name}
      {verified ? (
        <>
          <span tabIndex={0} aria-label="Aliado Verificado" className="peer ml-1.5 inline-flex cursor-help rounded-full align-[-2px]">
            <BadgeCheck className="h-4 w-4 text-violet-500" />
          </span>
          <span
            aria-hidden="true"
            className={`pointer-events-none invisible absolute left-0 z-30 w-max max-w-full rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium leading-snug tracking-normal text-white opacity-0 shadow-lg transition-all duration-200 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100 motion-reduce:transition-none dark:ring-1 dark:ring-white/15 ${placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
          >
            Aliado Verificado · Identidad y operación validadas por PawFinds
          </span>
        </>
      ) : null}
    </Tag>
  );
}

/** Cover photo with a gradient + category icon fallback. The parent sets the size. */
export function OrgImage({ org, className = "" }: { org: Organization; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const Icon = CATEGORY_META[org.category].icon;

  // An image can fail before React hydrates, in which case onError never fires.
  useEffect(() => {
    const image = ref.current;
    if (image?.complete && image.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div role="img" aria-label={org.name} className="grid h-full w-full place-items-center bg-gradient-to-br from-rose-200 to-violet-300 text-white dark:from-rose-500/40 dark:to-violet-600/50">
        <Icon className="h-10 w-10 max-h-[60%] max-w-[60%]" />
      </div>
    );
  }
  return (
    <img
      ref={ref}
      src={org.coverImage}
      alt={org.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

/** Three-zone modal: fixed header (plus optional subheader), scrolling body, fixed footer. */
export function ModalShell({ title, description, icon, subheader, scrollKey, closeOnBackdrop = true, onClose, footer, children }: {
  title: ReactNode;
  description: string;
  icon?: ReactNode;
  subheader?: ReactNode;
  /** Changing it scrolls the body back to the top. */
  scrollKey?: string | number;
  closeOnBackdrop?: boolean;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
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
      if (event.key === "Escape") closeRef.current();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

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
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.45)] outline-none dark:border-white/10 dark:bg-slate-900"
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6]" />
        <header className="flex shrink-0 items-start gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10 sm:px-6">
          {icon}
          <div className="min-w-0 flex-1">
            <div id={titleId} className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
          </div>
          <button type="button" aria-label="Cerrar modal" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200/90 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-300">
            <X className="h-4 w-4" />
          </button>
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
