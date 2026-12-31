import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Activity,
  Clock,
  Heart,
  House,
  LayoutGrid,
  List,
  Map as MapIcon,
  Phone,
  QrCode,
  ScanLine,
  Scissors,
  Search,
  SearchX,
  ShoppingBag,
  Siren,
  Sparkles,
  Stethoscope,
  Store,
  Tent,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { OrganizationCard } from "@/components/organizations/OrganizationCard";
import { OrganizationDetailModal } from "@/components/organizations/OrganizationDetailModal";
import { OrganizationsMap } from "@/components/organizations/OrganizationsMap";
import { PartnerModal } from "@/components/organizations/PartnerModal";
import { accentStyle } from "@/components/organizations/shared";
import { secondaryButtonClass } from "@/components/pets/ui";
import { listFavoriteIds, ORGANIZATIONS, toggleFavorite } from "@/services/organizationsService";
import type { Organization } from "@/types/organizations";

export const Route = createFileRoute("/organizations")({
  head: () => ({ meta: [{ title: "Organizaciones y Servicios — PawFinds" }] }),
  component: OrganizationsPage,
});

type Category = "all" | "veterinary" | "emergency" | "safe_point" | "shelter" | "grooming" | "daycare" | "pet_shop";
type Toggle = "open" | "microchip" | "favorites";

const CATEGORIES: { value: Category; label: string; icon: LucideIcon; matches: (org: Organization) => boolean }[] = [
  { value: "all", label: "Todos", icon: LayoutGrid, matches: () => true },
  { value: "emergency", label: "Urgencias 24h", icon: Siren, matches: (org) => org.is24h && (org.category === "veterinary" || org.category === "emergency_24h") },
  { value: "veterinary", label: "Veterinarias", icon: Stethoscope, matches: (org) => org.category === "veterinary" || org.category === "emergency_24h" },
  { value: "safe_point", label: "Puntos Seguros QR", icon: QrCode, matches: (org) => org.isSafePoint },
  { value: "shelter", label: "Refugios", icon: House, matches: (org) => org.category === "shelter" },
  { value: "grooming", label: "Peluquería", icon: Scissors, matches: (org) => org.category === "grooming" },
  { value: "daycare", label: "Guardería", icon: Tent, matches: (org) => org.category === "daycare" },
  { value: "pet_shop", label: "Tiendas", icon: ShoppingBag, matches: (org) => org.category === "pet_shop" },
];

const TOGGLES: { value: Toggle; label: string; icon: LucideIcon }[] = [
  { value: "open", label: "Abierto ahora", icon: Clock },
  { value: "microchip", label: "Microchip", icon: ScanLine },
  { value: "favorites", label: "Favoritos", icon: Heart },
];

const NO_TOGGLES: Record<Toggle, boolean> = { open: false, microchip: false, favorites: false };

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const pillClass = (active: boolean) =>
  `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
    active
      ? "border-slate-900 bg-slate-900 text-white dark:border-violet-300/50 dark:bg-violet-500/25 dark:text-violet-100"
      : "border-slate-200/95 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50/60 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-violet-400/40"
  }`;

function OrganizationsPage() {
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [toggles, setToggles] = useState(NO_TOGGLES);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [hoveredOrgId, setHoveredOrgId] = useState<string | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ id: string; booking: boolean } | null>(null);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  useEffect(() => {
    try {
      setFavorites(listFavoriteIds());
    } catch (error) {
      console.error("No se pudieron cargar los favoritos.", error);
      toast.error("No se pudieron cargar tus favoritos.");
    }
  }, []);

  // Favorites only affect the result set while their filter is on; keeping the list stable avoids map refits.
  const favoriteFilter = toggles.favorites ? favorites : null;
  const results = useMemo(() => {
    const matches = CATEGORIES.find((item) => item.value === category)!.matches;
    const needle = normalize(query.trim());
    return ORGANIZATIONS.filter((org) =>
      matches(org)
      && (!toggles.open || org.isOpenNow)
      && (!toggles.microchip || org.hasMicrochipReader)
      && (!favoriteFilter || favoriteFilter.includes(org.id))
      && (!needle || normalize([org.name, org.neighborhood, ...org.services].join(" ")).includes(needle)),
    ).sort((a, b) => a.distanceKm - b.distanceKm);
  }, [category, query, toggles.open, toggles.microchip, favoriteFilter]);

  const detailOrg = ORGANIZATIONS.find((org) => org.id === detail?.id);
  const emergency = category === "emergency";
  const nearest = emergency ? results[0] : undefined;

  const clearFilters = () => {
    setCategory("all");
    setQuery("");
    setToggles(NO_TOGGLES);
  };

  const toggleEmergency = () => {
    clearFilters();
    if (!emergency) setCategory("emergency");
    setSelectedOrgId(null);
  };

  const onToggleFavorite = (id: string) => {
    try {
      setFavorites(toggleFavorite(id));
    } catch (error) {
      console.error("No se pudo guardar el favorito.", error);
      toast.error("No se pudo guardar el favorito.");
    }
  };

  const openDetail = (id: string, booking = false) => {
    setSelectedOrgId(id);
    setDetail({ id, booking });
  };

  const selectFromMap = (id: string) => {
    setSelectedOrgId(id);
    // On small screens the list is hidden while the map shows, so this is a no-op there.
    document.getElementById(`card-${id}`)?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white/80 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-300/20 dark:bg-violet-400/10 dark:text-violet-200">
              <Store className="h-3.5 w-3.5" /> Red verificada · La Ceja
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Organizaciones y Servicios</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Veterinarias 24h, Puntos Seguros QR, refugios y aliados de confianza</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={emergency} onClick={toggleEmergency} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md shadow-rose-500/20 transition ${emergency ? "bg-rose-700 text-white ring-2 ring-rose-300" : "bg-rose-600 text-white hover:bg-rose-700"}`}>
              <Activity className="h-4 w-4" /> Urgencias 24h
            </button>
            <button type="button" onClick={() => setPartnerOpen(true)} className={`${secondaryButtonClass} bg-white/80 dark:bg-white/[0.04]`}>
              <Store className="h-4 w-4" /> Registrar negocio
            </button>
          </div>
        </header>

        {nearest ? (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-300/20 dark:bg-rose-500/10 dark:text-rose-200">
            <Siren className="h-5 w-5 shrink-0" />
            <p className="min-w-0 flex-1">
              <strong>La más cercana: {nearest.name}</strong> · {nearest.distanceKm.toFixed(1)} km · {nearest.neighborhood}
            </p>
            <a href={`tel:${nearest.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700">
              <Phone className="h-3.5 w-3.5" /> Llamar
            </a>
            <button type="button" onClick={() => openDetail(nearest.id)} className="rounded-full border border-rose-300 px-3.5 py-2 text-xs font-bold dark:border-rose-300/30">Ver ficha</button>
          </div>
        ) : null}

        <section aria-label="Filtros" className="space-y-2.5">
          <div className="pf-thin-scroll flex gap-1.5 overflow-x-auto p-0.5 pb-1.5">
            {CATEGORIES.map((item) => {
              const active = category === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  style={item.value === "all" ? ({ "--pf-accent": "#475569" } as CSSProperties) : accentStyle(item.value)}
                  onClick={() => setCategory(item.value)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-bold transition ${
                    active
                      ? "pf-accent-soft border-(--pf-accent) shadow-sm ring-1 ring-(--pf-accent)"
                      : "border-slate-200/90 bg-white/90 text-slate-600 hover:border-(--pf-accent) dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300"
                  }`}
                >
                  <span className="pf-accent-soft grid h-6 w-6 place-items-center rounded-full"><item.icon className="h-3.5 w-3.5" /></span>
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <label className="flex w-full min-w-0 items-center gap-2 rounded-full border border-slate-200/95 bg-white/90 px-4 py-2 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/25 dark:border-white/10 dark:bg-slate-900/70 md:max-w-sm md:flex-1">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar aliados" placeholder="Buscar por nombre, barrio o servicio..." className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100" />
              {query ? (
                <button type="button" aria-label="Borrar búsqueda" onClick={() => setQuery("")} className="text-slate-400 hover:text-violet-500"><X className="h-4 w-4" /></button>
              ) : null}
            </label>
            <div className="flex flex-wrap items-center gap-1.5 md:ml-auto md:justify-end">
              {TOGGLES.map((item) => (
                <button key={item.value} type="button" aria-pressed={toggles[item.value]} onClick={() => setToggles((current) => ({ ...current, [item.value]: !current[item.value] }))} className={pillClass(toggles[item.value])}>
                  <item.icon className="h-3.5 w-3.5" /> {item.label}
                </button>
              ))}
              <p aria-live="polite" className="ml-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                {results.length} {results.length === 1 ? "aliado" : "aliados"}
              </p>
            </div>
          </div>
        </section>

        <div className="flex justify-center gap-2 lg:hidden">
          <button type="button" aria-pressed={mobileView === "list"} onClick={() => setMobileView("list")} className={pillClass(mobileView === "list")}><List className="h-3.5 w-3.5" /> Lista</button>
          <button type="button" aria-pressed={mobileView === "map"} onClick={() => setMobileView("map")} className={pillClass(mobileView === "map")}><MapIcon className="h-3.5 w-3.5" /> Mapa</button>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className={`min-w-0 lg:col-span-7 lg:block ${mobileView === "list" ? "" : "hidden"}`}>
            {results.length ? (
              // Two columns return at xl: with the sidebar, lg is too narrow for two cards.
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {results.map((org) => (
                  <OrganizationCard
                    key={org.id}
                    org={org}
                    safePointView={category === "safe_point"}
                    favorite={favorites.includes(org.id)}
                    selected={selectedOrgId === org.id}
                    onHover={setHoveredOrgId}
                    onOpen={openDetail}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            ) : (
              <div className="pf-bento-panel flex flex-col items-center gap-3 p-10 text-center">
                <SearchX className="h-10 w-10 text-violet-400" />
                <p className="font-bold text-slate-900 dark:text-white">No encontramos aliados con esos filtros</p>
                <button type="button" onClick={clearFilters} className={secondaryButtonClass}>Limpiar filtros</button>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:col-span-5">
            <div className={`pf-bento-panel p-2 lg:block ${mobileView === "map" ? "" : "hidden"}`}>
              <ClientOnly fallback={<div className="h-[584px] animate-pulse rounded-2xl bg-muted" />}>
                <OrganizationsMap
                  organizations={results}
                  safePointView={category === "safe_point"}
                  hoveredOrgId={hoveredOrgId}
                  selectedOrgId={selectedOrgId}
                  onSelect={selectFromMap}
                  onOpen={openDetail}
                />
              </ClientOnly>
            </div>
            <aside className="pf-bento-panel pf-card-accent flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-violet-50 text-violet-600 dark:from-rose-400/10 dark:to-violet-400/10 dark:text-violet-200">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  PawFinds Select
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:bg-violet-400/15 dark:text-violet-200">Próximamente</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Servicios propios certificados con reporte GPS de paseo y garantía PawFinds.</p>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {detailOrg && detail ? (
        <OrganizationDetailModal key={detailOrg.id} org={detailOrg} focusBooking={detail.booking} onClose={() => setDetail(null)} />
      ) : null}
      {partnerOpen ? <PartnerModal onClose={() => setPartnerOpen(false)} /> : null}
    </AppShell>
  );
}
