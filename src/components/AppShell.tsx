import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  faPaw, faMagnifyingGlass, faMoon, faSun, faGauge, faMapLocationDot, faTriangleExclamation,
  faUsers, faBuilding, faHandsHolding, faCalendarDays, faHeart, faComments, faDog, faGear,
  faShieldHalved, faPlus, faBell, faBars, faUser,
} from "@fortawesome/free-solid-svg-icons";
import { ArrowLeft } from "lucide-react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { Icon } from "./Icon";
import { TerritorySelector } from "@/components/TerritorySelector";
import { initials, useSession } from "@/hooks/use-session";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import {
  Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";

type NavPath =
  | "/panel"
  | "/radar"
  | "/alerts"
  | "/community"
  | "/organizations"
  | "/volunteers"
  | "/events"
  | "/donations"
  | "/messages"
  | "/pets"
  | "/notifications"
  | "/settings"
  | "/admin";
type NavItem = { label: string; icon: IconDefinition; to: NavPath; soon?: boolean };
const NAV: NavItem[] = [
  { label: "Panel", icon: faGauge, to: "/panel" },
  { label: "Radar", icon: faMapLocationDot, to: "/radar" },
  { label: "Alertas", icon: faTriangleExclamation, to: "/alerts" },
  { label: "Comunidad", icon: faUsers, to: "/community" },
  { label: "Organizaciones", icon: faBuilding, to: "/organizations" },
  { label: "Voluntarios", icon: faHandsHolding, to: "/volunteers", soon: true },
  { label: "Eventos", icon: faCalendarDays, to: "/events", soon: true },
  { label: "Donaciones", icon: faHeart, to: "/donations", soon: true },
  { label: "Mensajes", icon: faComments, to: "/messages", soon: true },
  { label: "Mis mascotas", icon: faDog, to: "/pets" },
  { label: "Notificaciones", icon: faBell, to: "/notifications", soon: true },
  { label: "Ajustes", icon: faGear, to: "/settings", soon: true },
  { label: "Administración", icon: faShieldHalved, to: "/admin", soon: true },
];
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Principal", items: NAV.slice(0, 3) },
  { label: "Comunidad", items: NAV.slice(3, 8) },
  { label: "Mi espacio", items: NAV.slice(8) },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-primary-foreground shadow-soft dark:text-navy">
        <Icon icon={faPaw} />
      </span>
      <span className="text-xl font-extrabold tracking-tight max-[420px]:sr-only">PawFinds</span>
    </Link>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch (error) {
      console.error("No se pudo guardar la preferencia de tema.", error);
    }
  };
  return (
    <button onClick={toggle} aria-label={dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-muted transition">
      <Icon icon={dark ? faSun : faMoon} />
    </button>
  );
}

export function UserMenu() {
  const { user } = useSession();
  return user ? (
    <Link
      to="/profile"
      aria-label="Ver perfil"
      className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand p-0 text-sm font-bold leading-none text-primary-foreground dark:text-navy"
    >
      <span className="relative inline-flex h-full w-full items-center justify-center p-0 leading-none">
        {user.photoURL ? <img src={user.photoURL} alt="" className="absolute inset-0 h-full w-full rounded-full object-cover" /> : initials(user.displayName)}
        {user.verified && (
          <span className="absolute -bottom-1 -right-1">
            <span aria-label="Verificado" data-tip="Verificado" className="pf-tip pf-tip-end grid h-4 w-4 place-items-center rounded-full border-2 border-card bg-violet text-[8px] text-white">✓</span>
          </span>
        )}
      </span>
    </Link>
  ) : (
    <Link to="/login" className="ml-1 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-muted">
      Acceso
    </Link>
  );
}

function HeaderSearch() {
  const navigate = useNavigate();
  const { pathname, radarQuery } = useRouterState({
    select: ({ location }) => {
      const query = location.search["q"];
      return { pathname: location.pathname, radarQuery: typeof query === "string" ? query : "" };
    },
  });
  const [q, setQ] = useState(radarQuery);
  useEffect(() => setQ(pathname === "/radar" ? radarQuery : ""), [pathname, radarQuery]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    if (pathname === "/radar") return;
    navigate({ to: "/alerts", search: query ? { q: query } : {} });
  };
  return (
    <form onSubmit={submit} className="mx-auto hidden w-full max-w-xl items-center gap-3 rounded-xl bg-muted px-4 py-2.5 text-sm text-muted-foreground md:flex">
      <Icon icon={faMagnifyingGlass} />
      <input
        aria-label={pathname === "/radar" ? "Buscar alertas del Radar" : "Buscar"}
        value={q}
        onChange={(e) => {
          const value = e.target.value;
          setQ(value);
          if (pathname === "/radar") {
            navigate({ to: "/radar", search: value.trim() ? { q: value } : {}, replace: true });
          }
        }}
        placeholder="Busca mascotas por nombre, zona o descripción…"
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
      />
    </form>
  );
}

export function MobileMenu() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Abrir menú completo"
          className="grid h-10 w-10 place-items-center rounded-xl hover:bg-muted transition lg:hidden"
        >
          <Icon icon={faBars} />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto p-4">
        <SheetTitle className="mb-5 text-left">Menú PawFinds</SheetTitle>
        <div className="space-y-2">
          {NAV_GROUPS.map((group) => (
            <section key={group.label}>
              <p className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <SheetClose asChild key={item.to}>
                    <NavLink item={item} active={isActivePath(path, item.to)} />
                  </SheetClose>
                ))}
              </div>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function isActivePath(path: string, to: string) {
  return to === "/pets" || to === "/organizations" || to === "/community" ? path.startsWith(to) : path === to;
}

function NavLink({ item, active = false }: { item: NavItem; active?: boolean }) {
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-primary text-primary-foreground shadow-soft"
          : item.soon
            ? "text-muted-foreground/75 transition-colors duration-200 hover:bg-sidebar-accent hover:text-foreground"
            : "text-muted-foreground transition-colors duration-200 hover:bg-sidebar-accent hover:text-foreground"
      }`}
    >
      <Icon icon={item.icon} className="w-4" fixedWidth />
      <span className="flex-1 whitespace-nowrap">{item.label}</span>
      {item.soon && (
        <span className="rounded-full border border-slate-200/60 bg-slate-100/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400 dark:border-white/[0.06] dark:bg-white/[0.035] dark:text-slate-500">
          PRONTO
        </span>
      )}
    </Link>
  );
}

const PAW_SPOTS = [
  "right-6 top-24 h-16 w-16 rotate-[24deg]",
  "right-24 top-44 h-11 w-11 rotate-[10deg]",
  "bottom-28 right-8 h-14 w-14 -rotate-[18deg]",
  "bottom-8 right-32 h-12 w-12 -rotate-[34deg]",
  "bottom-10 left-4 h-16 w-16 -rotate-[28deg] lg:left-72",
  "bottom-32 left-20 h-11 w-11 -rotate-[12deg] lg:left-[22rem]",
  "left-3 top-28 h-12 w-12 -rotate-[30deg] lg:left-[17rem]",
];

function AtmosphereBackground() {
  return (
    <div aria-hidden="true" className="pf-atmosphere pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#EEF1F7] bg-none!">
      <span className="pf-aurora pf-aurora-coral opacity-[0.36] dark:opacity-100" />
      <span className="pf-aurora pf-aurora-violet opacity-[0.32] dark:opacity-100" />
      <span className="pf-aurora pf-aurora-indigo hidden dark:block" />
      <div className="pf-atmosphere-dots absolute inset-0" />
      {PAW_SPOTS.map((spot) => (
        <svg key={spot} viewBox="0 0 64 64" fill="currentColor" className={`absolute text-violet-500/[0.08] dark:text-violet-300/[0.06] ${spot}`}>
          <ellipse cx="32" cy="42" rx="13" ry="17" />
          <ellipse cx="13" cy="21" rx="5.5" ry="8" />
          <ellipse cx="27" cy="12" rx="5.5" ry="8" />
          <ellipse cx="42" cy="14" rx="5.5" ry="8" />
          <ellipse cx="55" cy="25" rx="5" ry="7" />
        </svg>
      ))}
    </div>
  );
}

export function AppShell({ children, fullBleed }: { children: ReactNode; fullBleed?: boolean }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const tintCanvas = path !== "/" && !path.startsWith("/login") && !path.startsWith("/radar");
  return (
    <div className="min-h-screen bg-background">
      {tintCanvas ? <AtmosphereBackground /> : null}
      <header className="glass sticky top-0 z-[1000] grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-x-0 border-t-0 bg-white/95 backdrop-blur-md px-4 dark:bg-slate-950/95 lg:px-6">
        <div className="flex items-center gap-1 sm:gap-2">
          {path !== "/" ? (
            <button type="button" aria-label="Volver" data-tip="Volver" onClick={() => window.history.back()} className="pf-tip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : null}
          <MobileMenu />
          <Logo />
        </div>
        <HeaderSearch />
        <div className="flex items-center gap-1 justify-self-end">
          <TerritorySelector />
          <Link to="/report" className="hidden items-center gap-2 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-4 py-2 text-sm font-semibold text-white shadow-soft transition-opacity hover:opacity-90 sm:flex"><Icon icon={faPlus} />Reportar</Link>
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>

      <div className="relative z-[1] flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col gap-0.5 overflow-y-auto border-r bg-sidebar p-2.5 lg:flex">
          {NAV_GROUPS.map((group) => (
            <section key={group.label}>
              <p className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.to} item={item} active={isActivePath(path, item.to)} />
                ))}
              </div>
            </section>
          ))}
        </aside>
        <main className={`relative isolate min-w-0 flex-1 ${fullBleed ? "pb-24 lg:pb-0" : "p-4 pb-28 lg:p-8 lg:pb-28"}`}>
          <div className="relative z-10">{children}</div>
        </main>
      </div>

      <nav className="glass fixed inset-x-3 bottom-3 z-[1000] grid grid-cols-5 items-center rounded-2xl px-2 py-2 shadow-float lg:hidden">
        {([
          ["/radar", faMapLocationDot, "Radar"],
          ["/alerts", faTriangleExclamation, "Alertas"],
          ["/report", faPlus, "Reportar"],
          ["/pets", faDog, "Mascotas"],
          ["/profile", faUser, "Perfil"],
        ] as const).map(([to, icon, label]) =>
          <Link
            key={label}
            to={to}
            aria-label={label === "Reportar" ? "+ Reportar" : label}
            className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold ${label === "Reportar" ? "-mt-6 text-brand" : isActivePath(path, to) ? "text-coral" : "text-muted-foreground"}`}
          >
            <span className={label === "Reportar" ? "grid h-12 w-12 place-items-center rounded-full bg-brand text-xl text-primary-foreground shadow-glow dark:text-navy" : "grid h-6 place-items-center"}>
              <Icon icon={icon} className="text-lg" />
            </span>
            {label}
          </Link>
        )}
      </nav>
    </div>
  );
}
