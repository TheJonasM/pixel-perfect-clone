import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  faPaw, faBullhorn, faMapLocationDot, faSatelliteDish, faUsers, faTruckMedical, faHouseMedical, faArrowRight,
  faEnvelope, faCircleQuestion,
} from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { Logo, MobileMenu, ThemeToggle, UserMenu } from "@/components/AppShell";
import { TerritorySelector } from "@/components/TerritorySelector";
import { AlertCard } from "@/components/AlertCard";
import { MOCK_STATS } from "@/lib/data";
import { ALERTS_CHANGE_EVENT, distanceKm, getAlertPublicCoordinates, getPublicAlerts } from "@/services/alertsService";
import { MOCK_ALERTS } from "@/data/mockAlerts";
import { useTerritory } from "@/contexts/TerritoryContext";
import pet1 from "@/assets/pet-1.jpg";
import pet2 from "@/assets/pet-2.jpg";
import { SOCIAL_LINKS, type BrandIcon } from "@/data/brandLinks";
import type { PetAlert } from "@/types/alerts";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PawFinds — Mascotas que encuentran el camino a casa" },
      { name: "description", content: "Una red comunitaria para ayudar a encontrar mascotas y brindarles cuidado." },
      { property: "og:title", content: "PawFinds — Rescate y cuidado animal" },
      { property: "og:description", content: "Una comunidad que ayuda a las mascotas a volver a casa." },
    ],
  }),
  component: Landing,
});

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const target = Math.max(1, Math.floor(to));
  const [n, setN] = useState(1);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const progress = Math.min(Math.max((t - t0) / 1800, 0), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setN(Math.max(1, Math.min(target, Math.round(1 + (target - 1) * eased))));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{n.toLocaleString("es-CO")}{suffix}</>;
}

const STATS = MOCK_STATS;

const FEATURES = [
  { icon: faSatelliteDish, title: "Radar de rescate", text: "Alertas de mascotas perdidas, encontradas y avistamientos en tu zona.", to: "/radar", tone: "bg-violet/15 text-violet" },
  { icon: faUsers, title: "Red comunitaria", text: "Personas rescatistas, voluntarias y refugios conectados.", to: "/community", tone: "bg-coral/15 text-coral" },
  { icon: faTruckMedical, title: "Zonas de emergencia", text: "Casos urgentes y zonas de riesgo para apoyar a quienes están cerca.", to: "/alerts", tone: "bg-amber/20 text-amber" },
  { icon: faHouseMedical, title: "Refugios y veterinarias", text: "Encuentra lugares de cuidado animal cerca de ti.", to: "/organizations", tone: "bg-mint/15 text-mint" },
];

function SocialIcon({ name }: { name: BrandIcon }) {
  const props = { "aria-hidden": true as const, className: "h-[18px] w-[18px]", viewBox: "0 0 24 24", fill: "currentColor" };
  switch (name) {
    case "instagram":
      return <svg {...props}><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm4.5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" /></svg>;
    case "facebook":
      return <svg {...props}><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9c-.5-.1-1.5-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3V10H7.5v3h2.8v8h3.2Z" /></svg>;
    case "tiktok":
      return <svg {...props}><path d="M19.6 7.1a6.9 6.9 0 0 1-4.2-2v9.1a5.6 5.6 0 1 1-5.6-5.6c.4 0 .8 0 1.2.1v3.1a2.6 2.6 0 1 0 1.4 2.3V2h3.1c.3 2.1 1.8 3.8 4.1 4.1v1Z" /></svg>;
    case "x":
      return <svg {...props}><path d="M18.9 1.2h3.7l-8.1 9.2L24 22.8h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9 6.1-6.9Zm-1.3 19.5h2L6.5 3.2H4.3l13.3 17.5Z" /></svg>;
    case "whatsapp":
      return <svg {...props}><path d="M12 2a9.8 9.8 0 0 0-8.5 14.7L2 22l5.5-1.4A9.8 9.8 0 1 0 12 2Zm0 2a7.8 7.8 0 1 1-3.9 14.6l-.6-.3-2.8.7.7-2.7-.4-.7A7.8 7.8 0 0 1 12 4Zm-3.1 3c-.3 0-.7.1-.9.5-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.8 4.2 2.4.9 2.9.7 3.5.6.5-.1 1.7-.7 1.9-1.3.2-.6.2-1.2.1-1.3-.1-.1-.3-.2-.7-.4l-1.7-.8c-.2-.1-.4-.1-.6.2l-.8 1c-.2.2-.3.2-.6.1a6.4 6.4 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.3 0-.4.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.5-.7-.8-.7h-.7Z" /></svg>;
    case "youtube":
      return <svg {...props}><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" /></svg>;
  }
}

function Landing() {
  const { territory, userCoordinates } = useTerritory();
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement>(null);
  const center = userCoordinates ?? territory.center;
  const [alerts, setAlerts] = useState<PetAlert[]>(MOCK_ALERTS);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getPublicAlerts().then((items) => {
        if (active) setAlerts(items);
      }).catch((error: unknown) => {
        console.error("No se pudieron cargar las alertas recientes de la portada.", error);
      });
    };
    refresh();
    window.addEventListener(ALERTS_CHANGE_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(ALERTS_CHANGE_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    if (!languageMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !languageMenuRef.current?.contains(event.target)) {
        setLanguageMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLanguageMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [languageMenuOpen]);
  const recentAlerts = useMemo(() => alerts
    .map((alert) => ({
      alert,
      distance: center ? distanceKm(center, getAlertPublicCoordinates(alert)) : null,
    }))
    .sort((left, right) => right.alert.createdAt.localeCompare(left.alert.createdAt)), [alerts, center]);
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* background */}
      <div className="bg-hero pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 14 }).map((_, index) => {
          const trackIndex = index % 7;
          const rightTrack = index >= 7;
          return (
            <Icon
              key={index}
              icon={faPaw}
              className="paw-footprint animate-paw-step absolute text-[#F43F5E]/[0.22] dark:text-[#8B5CF6]/[0.18]"
              style={{
                left: rightTrack ? undefined : `${4 + trackIndex * 2.4 + (trackIndex % 2 ? 1.4 : 0)}%`,
                right: rightTrack ? `${4 + trackIndex * 2.4 + (trackIndex % 2 ? 1.4 : 0)}%` : undefined,
                top: `${18 + trackIndex * 10}%`,
                rotate: trackIndex % 2 ? "12deg" : "-12deg",
                fontSize: "36px",
                animationDelay: `${trackIndex * 0.38}s`,
              }}
            />
          );
        })}
      </div>

      <header className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <MobileMenu />
          <Logo />
        </div>
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/radar" className="hover:text-foreground">Radar</Link>
          <Link to="/alerts" className="hover:text-foreground">Alertas</Link>
          <Link to="/community" className="hover:text-foreground">Comunidad</Link>
          <Link to="/panel" className="hover:text-foreground">Panel</Link>
        </nav>
        <div className="flex items-center gap-2">
          <TerritorySelector />
          <ThemeToggle />
          <UserMenu />
          <Link to="/radar" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Abrir aplicación</Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div>
          <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
            <span className="relative flex h-2 w-2"><span className="animate-ping-slow absolute inset-0 rounded-full bg-mint" /><span className="relative h-2 w-2 rounded-full bg-mint" /></span>
            {MOCK_STATS[1]!.value} alertas activas cerca de ti
          </span>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Ayudamos a las mascotas a <span className="text-brand">volver a casa</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Una red de rescate animal impulsada por la comunidad, la tecnología y el cuidado.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/report" className="group inline-flex items-center gap-2 rounded-2xl bg-brand px-6 py-4 font-bold text-primary-foreground shadow-glow transition hover:scale-[1.03] dark:text-navy">
              <Icon icon={faBullhorn} /> Reportar mascota
            </Link>
            <Link to="/radar" className="glass inline-flex items-center gap-2 rounded-2xl px-6 py-4 font-bold transition hover:scale-[1.03]">
              <Icon icon={faMapLocationDot} /> Explorar mapa
            </Link>
          </div>
        </div>

        {/* floating visual */}
        <div className="relative mx-auto h-[460px] w-full max-w-md">
          <div className="absolute inset-0 m-auto h-80 w-80 rounded-full border border-violet/30" />
          <div className="absolute inset-0 m-auto h-56 w-56 rounded-full border border-coral/30" />
          <div className="animate-ping-slow absolute inset-0 m-auto h-24 w-24 rounded-full bg-coral/30" />
          <div className="animate-float glass absolute left-0 top-6 z-10 w-60 rounded-3xl p-3 shadow-float">
            <img src={pet1} alt="Luna, perra de pelaje claro" className="aspect-[4/3] w-full rounded-2xl object-cover" width={816} height={816} />
            <div className="mt-3 flex items-center justify-between px-1">
              <div><div className="font-extrabold">Luna</div><div className="text-xs text-muted-foreground">Perdida · cerca de ti</div></div>
              <span className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-bold text-coral">URGENTE</span>
            </div>
          </div>
          <div className="animate-float glass absolute bottom-6 right-0 z-10 w-56 rounded-3xl p-3 shadow-float" style={{ animationDelay: "1.5s" }}>
            <img src={pet2} alt="Milo, gato naranja" className="aspect-[4/3] w-full rounded-2xl object-cover" width={816} height={816} />
            <div className="mt-3 flex items-center justify-between px-1">
              <div><div className="font-extrabold">Milo</div><div className="text-xs text-muted-foreground">Encontrado · cerca de ti</div></div>
              <span className="rounded-full bg-mint/15 px-2 py-0.5 text-[11px] font-bold text-mint">ENCONTRADO</span>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5">
        <div className="glass grid grid-cols-2 gap-4 rounded-3xl p-8 shadow-soft md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${s.color}`}><Counter to={s.value} /></div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-right text-xs text-muted-foreground">Datos de demostración</p>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 py-24">
        <h2 className="max-w-2xl text-4xl font-extrabold tracking-tight">Una comunidad para cada rescate.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Link key={f.title} to={f.to} className="lift block rounded-3xl border bg-card p-6 shadow-soft">
              <span className={`grid h-12 w-12 place-items-center rounded-full text-lg ${f.tone}`}><Icon icon={f.icon} /></span>
              <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-24">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-extrabold tracking-tight">Alertas de mascotas cerca de ti · {territory.name}</h2>
          <Link to="/alerts" className="text-sm font-semibold text-coral">Ver todas las alertas <Icon icon={faArrowRight} /></Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {recentAlerts.slice(0, 4).map(({ alert, distance }) => (
            <AlertCard key={alert.id} alert={alert} distanceKm={distance} />
          ))}
        </div>
      </section>

      <footer id="pawfinds-footer" className="relative z-10 border-t bg-card/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_0.8fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">Una red global para ayudar a las mascotas a volver a casa con comunidad, tecnología y cuidado.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {SOCIAL_LINKS.map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-muted-foreground transition duration-200 hover:-translate-y-0.5 hover:border-transparent hover:bg-gradient-to-r hover:from-[#F43F5E] hover:to-[#8B5CF6] hover:text-white hover:shadow-glow">
                  <SocialIcon name={social.icon} />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label="Explorar" className="space-y-3 text-sm">
            <h3 className="font-extrabold">Explorar</h3>
            <Link to="/radar" className="block text-muted-foreground hover:text-foreground">Radar en vivo</Link>
            <Link to="/alerts" className="block text-muted-foreground hover:text-foreground">Alertas</Link>
            <Link to="/report" className="block text-muted-foreground hover:text-foreground">Reportar mascota</Link>
            <Link to="/community" className="block text-muted-foreground hover:text-foreground">Comunidad</Link>
          </nav>
          <div className="flex flex-col gap-2 text-sm">
            <h3 className="font-extrabold">Contacto y soporte</h3>
            <a href="mailto:soporte@pawfinds.app" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"><Icon icon={faEnvelope} className="text-xs" />soporte@pawfinds.app</a>
            <Link to="/support" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"><Icon icon={faCircleQuestion} className="text-xs" />Centro de ayuda</Link>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("pawfinds:rastro-open"))}
              className="mt-2 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-bold transition hover:bg-muted">
              <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] p-[1px]">
                <span className="block h-full w-full overflow-hidden rounded-full bg-card">
                  <img src="/RASTRO1.jpeg" alt="" className="h-full w-full scale-[1.45] object-cover" />
                </span>
              </span>
              Hablar con Rastro
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t px-5 py-5 text-xs text-muted-foreground md:pr-44">
          <span>© PawFinds</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/privacy" className="transition hover:text-foreground">Privacidad</Link>
            <Link to="/terms" className="transition hover:text-foreground">Términos</Link>
            <Link to="/support" className="transition hover:text-foreground">Seguridad y confianza</Link>
            <div ref={languageMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={languageMenuOpen}
                onClick={() => setLanguageMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition hover:bg-muted hover:text-foreground"
              >
                <span aria-hidden="true">🌐</span> Español <span aria-hidden="true">▾</span>
              </button>
              {languageMenuOpen ? (
                <div role="menu" aria-label="Seleccionar idioma" className="absolute bottom-full right-0 z-50 mb-2 min-w-40 rounded-xl border border-border bg-white p-1.5 text-foreground shadow-xl dark:bg-slate-900">
                  <button type="button" role="menuitemradio" aria-checked="true" onClick={() => setLanguageMenuOpen(false)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-semibold hover:bg-muted">
                    Español <span aria-hidden="true">✓</span>
                  </button>
                  <div role="menuitem" aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2 text-muted-foreground">
                    English <span className="text-[10px] uppercase tracking-wide">Pronto</span>
                  </div>
                  <div role="menuitem" aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2 text-muted-foreground">
                    Português <span className="text-[10px] uppercase tracking-wide">Pronto</span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
