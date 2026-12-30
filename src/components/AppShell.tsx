import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  faPaw, faMagnifyingGlass, faMoon, faSun, faGauge, faMapLocationDot, faTriangleExclamation,
  faUsers, faBuilding, faHandsHolding, faCalendarDays, faHeart, faComments, faDog, faGear,
  faShieldHalved, faPlus, faBullhorn, faBell, faBars, faUser,
} from "@fortawesome/free-solid-svg-icons";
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
  { label: "Comunidad", icon: faUsers, to: "/community", soon: true },
  { label: "Organizaciones", icon: faBuilding, to: "/organizations", soon: true },
  { label: "Voluntarios", icon: faHandsHolding, to: "/volunteers", soon: true },
  { label: "Eventos", icon: faCalendarDays, to: "/events", soon: true },
  { label: "Donaciones", icon: faHeart, to: "/donations", soon: true },
  { label: "Mensajes", icon: faComments, to: "/messages", soon: true },
  { label: "Mis mascotas", icon: faDog, to: "/pets", soon: true },
  { label: "Notificaciones", icon: faBell, to: "/notifications", soon: true },
  { label: "Ajustes", icon: faGear, to: "/settings", soon: true },
  { label: "Administración", icon: faShieldHalved, to: "/admin", soon: true },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-primary-foreground shadow-soft dark:text-navy">
        <Icon icon={faPaw} />
      </span>
      <span className="text-xl font-extrabold tracking-tight">PawFinds</span>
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
        {user.verified && <span title="Verificado" className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full border-2 border-card bg-violet text-[8px] text-white">✓</span>}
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
        <div className="space-y-1">
          {NAV.map((item) => (
            <SheetClose asChild key={item.to}>
              <NavLink item={item} />
            </SheetClose>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NavLink({ item, active = false }: { item: NavItem; active?: boolean }) {
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-primary text-primary-foreground shadow-soft"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
      }`}
    >
      <Icon icon={item.icon} className="w-4" fixedWidth />
      <span className="flex-1 whitespace-nowrap">{item.label}</span>
      {item.soon && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          PRONTO
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children, fullBleed }: { children: ReactNode; fullBleed?: boolean }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-[1000] grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-x-0 border-t-0 bg-white/95 backdrop-blur-md px-4 dark:bg-slate-950/95 lg:px-6">
        <div className="flex items-center gap-2">
          <MobileMenu />
          <Logo />
        </div>
        <HeaderSearch />
        <div className="flex items-center gap-1 justify-self-end">
          <TerritorySelector />
          <Link to="/report" className="hidden items-center gap-2 rounded-xl bg-brand px-3 py-2 text-sm font-bold text-primary-foreground sm:flex dark:text-navy"><Icon icon={faBullhorn} />+ Reportar</Link>
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col gap-0.5 overflow-y-auto border-r bg-sidebar p-2.5 lg:flex">
          {NAV.map((item) => (
            <NavLink key={item.to} item={item} active={path === item.to} />
          ))}
        </aside>
        <main className={`min-w-0 flex-1 pb-24 lg:pb-0 ${fullBleed ? "" : "p-4 lg:p-8"}`}>{children}</main>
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
            className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold ${label === "Reportar" ? "-mt-6 text-brand" : path === to ? "text-coral" : "text-muted-foreground"}`}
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
