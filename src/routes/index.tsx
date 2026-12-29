import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  faPaw, faBullhorn, faMapLocationDot, faSatelliteDish, faUsers, faTruckMedical, faHouseMedical, faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { Logo, MobileMenu, ThemeToggle } from "@/components/AppShell";
import { TerritorySelector } from "@/components/TerritorySelector";
import { AlertCard } from "@/components/AlertCard";
import { ALERTS, MOCK_STATS } from "@/lib/data";
import pet1 from "@/assets/pet-1.jpg";
import pet2 from "@/assets/pet-2.jpg";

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
  { icon: faSatelliteDish, title: "Radar de rescate", text: "Alertas de mascotas perdidas, encontradas y avistamientos en tu zona." },
  { icon: faUsers, title: "Red comunitaria", text: "Personas rescatistas, voluntarias y refugios conectados." },
  { icon: faTruckMedical, title: "Zonas de emergencia", text: "Casos urgentes y zonas de riesgo para apoyar a quienes están cerca." },
  { icon: faHouseMedical, title: "Refugios y veterinarias", text: "Encuentra lugares de cuidado animal cerca de ti." },
];

function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* background */}
      <div className="bg-hero pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 14 }).map((_, i) => (
          <Icon key={i} icon={faPaw}
            className="animate-drift absolute text-violet/20"
            style={{ left: `${(i * 37) % 100}%`, bottom: "-40px", fontSize: 12 + (i % 4) * 8, animationDelay: `${i * 1.1}s`, animationDuration: `${12 + (i % 5) * 3}s` }} />
        ))}
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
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
          <Link to="/login" className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-muted">Acceso</Link>
          <Link to="/radar" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Abrir aplicación</Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div>
          <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
            <span className="relative flex h-2 w-2"><span className="animate-ping-slow absolute inset-0 rounded-full bg-mint" /><span className="relative h-2 w-2 rounded-full bg-mint" /></span>
            {MOCK_STATS[1]!.value} alertas activas en tu comunidad
          </span>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Ayudamos a las mascotas a <span className="text-brand">volver a casa.</span>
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
          <div className="animate-float glass absolute left-0 top-6 w-60 rounded-3xl p-3 shadow-float">
            <img src={pet1} alt="Max, perro golden retriever" className="aspect-[4/3] w-full rounded-2xl object-cover" width={816} height={816} />
            <div className="mt-3 flex items-center justify-between px-1">
              <div><div className="font-extrabold">Luna</div><div className="text-xs text-muted-foreground">Perdida · Parque Principal · La Ceja</div></div>
              <span className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-bold text-coral">URGENTE</span>
            </div>
          </div>
          <div className="animate-float glass absolute bottom-6 right-0 w-56 rounded-3xl p-3 shadow-float" style={{ animationDelay: "1.5s" }}>
            <img src={pet2} alt="Luna, gata atigrada" className="aspect-[4/3] w-full rounded-2xl object-cover" width={816} height={816} />
            <div className="mt-3 flex items-center justify-between px-1">
              <div><div className="font-extrabold">Milo</div><div className="text-xs text-muted-foreground">Encontrado · San Cayetano</div></div>
              <span className="rounded-full bg-mint/15 px-2 py-0.5 text-[11px] font-bold text-mint">ENCONTRADA</span>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5">
        <div className="glass grid grid-cols-2 gap-6 rounded-3xl p-8 shadow-soft md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${s.color}`}><Counter to={s.value} /></div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 py-24">
        <h2 className="max-w-2xl text-4xl font-extrabold tracking-tight">Una comunidad para cada rescate.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="lift rounded-3xl border bg-card p-6 shadow-soft">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-lg text-accent-foreground"><Icon icon={f.icon} /></span>
              <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-24">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-extrabold tracking-tight">Alertas cerca de ti</h2>
          <Link to="/alerts" className="text-sm font-semibold text-coral">Ver todas las alertas <Icon icon={faArrowRight} /></Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ALERTS.slice(0, 4).map((p) => <AlertCard key={p.id} pin={p} />)}
        </div>
      </section>

      <footer className="relative z-10 border-t py-8 text-center text-sm text-muted-foreground">
        © 2026 PawFinds · Una red de rescate animal
      </footer>
    </div>
  );
}
