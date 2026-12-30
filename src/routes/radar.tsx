import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { faArrowLeft, faChevronLeft, faChevronRight, faLocationDot, faMagnifyingGlass, faSliders, faXmark } from "@fortawesome/free-solid-svg-icons";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { StateBox } from "@/components/StateBox";
import { PetPhoto } from "@/components/PetPhoto";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useTerritory } from "@/contexts/TerritoryContext";
import { getAlerts } from "@/services/alertsService";
import { colombiaDate, relativeDate } from "@/lib/data";
import type { AlertStatus, PetAlert, Species } from "@/types/alerts";

const PetMap = lazy(() => import("@/components/PetMap"));

export const Route = createFileRoute("/radar")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const query = search["q"];
    return typeof query === "string" ? { q: query } : {};
  },
  head: () => ({
    meta: [
      { title: "Radar de rescate — PawFinds" },
      { name: "description", content: "Alertas de mascotas cerca de ti y en todo el mundo." },
      { property: "og:title", content: "Radar de rescate — PawFinds" },
      { property: "og:description", content: "Explora alertas de mascotas cerca de ti." },
    ],
  }),
  component: MapPage,
});

type StatusFilter = AlertStatus | "all";
type SpeciesFilter = Species | "all";
type ScreenView = "map" | "list";
const RADII = [1, 3, 5, 10] as const;
const STATUS_ORDER: AlertStatus[] = ["lost", "sighted", "found"];
const STATUS_LABEL: Record<AlertStatus, string> = { lost: "Perdida", sighted: "Avistada", found: "Encontrada" };
const SPECIES_LABEL: Record<Species, string> = { dog: "Perro", cat: "Gato", other: "Otro" };
const STATUS_COLOR: Record<AlertStatus, string> = { lost: "var(--coral)", sighted: "var(--amber)", found: "var(--mint)" };

function distanceKm(lat: number, lng: number, fromLat: number, fromLng: number) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(lat - fromLat);
  const dLng = radians(lng - fromLng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(fromLat)) * Math.cos(radians(lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

function geolocationErrorMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    return "Permiso denegado: habilita Ubicación para este sitio desde el candado de Chrome y permite el acceso a la ubicación en Windows.";
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Ubicación no disponible: activa los Servicios de ubicación de Windows y revisa que Chrome pueda acceder a la ubicación.";
  }
  if (error.code === error.TIMEOUT) {
    return "La ubicación agotó el tiempo de espera. Revisando señal GPS o Wi-Fi y permisos de ubicación de Chrome y Windows.";
  }
  return "No se pudo obtener la ubicación. Revisa los permisos del navegador y los Servicios de ubicación de Windows.";
}

const locationPermissionMessage = "Ubicación bloqueada: permite el acceso para este sitio desde el candado de Chrome y activa la ubicación en Windows.";

function MapPage() {
  const navigate = useNavigate();
  const { q } = Route.useSearch();
  const { territory, userCoordinates, locationStatus, requestLocation } = useTerritory();
  const [alerts, setAlerts] = useState<PetAlert[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [liveUserLocation, setLiveUserLocation] = useState(userCoordinates);
  const [locationCenterRequest, setLocationCenterRequest] = useState(0);
  const [locationAccuracy, setLocationAccuracy] = useState(100);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const liveLocationRef = useRef(liveUserLocation);
  const highAccuracyWatchRef = useRef<number | null>(null);
  const fallbackWatchRef = useRef<number | null>(null);
  const initialPositionRequestPendingRef = useRef(false);
  const locationEffectActiveRef = useRef(false);
  const query = q ?? "";
  const [status, setStatus] = useState<StatusFilter>("all");
  const [species, setSpecies] = useState<SpeciesFilter>("all");
  const [radius, setRadius] = useState<number>(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<ScreenView>("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const isGlobal = territory.id === "world";
  const distanceOrigin = isGlobal ? liveUserLocation : territory.center;

  useEffect(() => {
    if (!userCoordinates) return;
    liveLocationRef.current = userCoordinates;
    setLiveUserLocation(userCoordinates);
  }, [userCoordinates]);

  const startLiveLocation = useCallback(({ centerMap = false }: { centerMap?: boolean } = {}) => {
    if (typeof navigator === "undefined") return;
    const geolocation = navigator.geolocation;
    if (!geolocation) {
      setLocationNotice("Este navegador no permite compartir ubicación. Puedes seguir explorando el Radar.");
      return;
    }

    if (centerMap) setLocationCenterRequest((request) => request + 1);

    const updateLocation = ({ coords }: GeolocationPosition) => {
      if (!locationEffectActiveRef.current) return;
      const coordinates = { lat: coords.latitude, lng: coords.longitude };
      initialPositionRequestPendingRef.current = false;
      liveLocationRef.current = coordinates;
      setLiveUserLocation(coordinates);
      setLocationAccuracy(coords.accuracy);
      setLocationNotice(null);
    };
    const fallbackError = (error: GeolocationPositionError) => {
      if (!locationEffectActiveRef.current) return;
      setLocationNotice(geolocationErrorMessage(error));
      if (error.code === error.PERMISSION_DENIED && fallbackWatchRef.current !== null) {
        geolocation.clearWatch(fallbackWatchRef.current);
        fallbackWatchRef.current = null;
      }
    };
    const startFallback = (error?: GeolocationPositionError) => {
      if (fallbackWatchRef.current !== null) return;
      if (error) {
        setLocationNotice(`${geolocationErrorMessage(error)} Intentando una ubicación aproximada.`);
      }
      if (highAccuracyWatchRef.current !== null) {
        geolocation.clearWatch(highAccuracyWatchRef.current);
        highAccuracyWatchRef.current = null;
      }
      fallbackWatchRef.current = geolocation.watchPosition(
        updateLocation,
        fallbackError,
        { enableHighAccuracy: false, timeout: 15_000, maximumAge: 30_000 },
      );
    };
    const handleHighAccuracyError = (error: GeolocationPositionError) => {
      if (!locationEffectActiveRef.current) return;
      if (error.code === error.PERMISSION_DENIED) {
        setLocationNotice(geolocationErrorMessage(error));
        if (highAccuracyWatchRef.current !== null) {
          geolocation.clearWatch(highAccuracyWatchRef.current);
          highAccuracyWatchRef.current = null;
        }
        return;
      }
      startFallback(error);
    };
    const startHighAccuracy = () => {
      if (highAccuracyWatchRef.current !== null || fallbackWatchRef.current !== null) return;
      highAccuracyWatchRef.current = geolocation.watchPosition(
        updateLocation,
        handleHighAccuracyError,
        { enableHighAccuracy: true, timeout: 8_000, maximumAge: 10_000 },
      );
    };

    if ((centerMap || !liveLocationRef.current) && !initialPositionRequestPendingRef.current) {
      initialPositionRequestPendingRef.current = true;
      geolocation.getCurrentPosition(
        updateLocation,
        (error) => {
          if (!locationEffectActiveRef.current) return;
          initialPositionRequestPendingRef.current = false;
          if (error.code === error.PERMISSION_DENIED) {
            setLocationNotice(geolocationErrorMessage(error));
          } else {
            startFallback(error);
          }
        },
        { enableHighAccuracy: true, timeout: 8_000, maximumAge: 10_000 },
      );
    }
    startHighAccuracy();
  }, []);

  useEffect(() => {
    if (userCoordinates) startLiveLocation({ centerMap: false });
  }, [startLiveLocation, userCoordinates]);

  useEffect(() => {
    let disposed = false;
    let permissionStatus: PermissionStatus | null = null;
    const clearLocationWatches = () => {
      if (typeof navigator !== "undefined" && navigator.geolocation) {
        if (highAccuracyWatchRef.current !== null) navigator.geolocation.clearWatch(highAccuracyWatchRef.current);
        if (fallbackWatchRef.current !== null) navigator.geolocation.clearWatch(fallbackWatchRef.current);
      }
      highAccuracyWatchRef.current = null;
      fallbackWatchRef.current = null;
    };
    locationEffectActiveRef.current = true;
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      void navigator.permissions.query({ name: "geolocation" }).then((permission) => {
        if (disposed) return;
        permissionStatus = permission;
        if (permission.state === "granted") startLiveLocation({ centerMap: false });
        else if (permission.state === "denied") setLocationNotice(locationPermissionMessage);
        permissionStatus.onchange = () => {
          if (permission.state === "granted") {
            startLiveLocation({ centerMap: true });
          } else if (permission.state === "denied") {
            setLocationNotice(locationPermissionMessage);
            clearLocationWatches();
          }
        };
      }).catch((error: unknown) => {
        console.warn("No se pudo consultar el permiso de ubicación.", error);
      });
    }
    return () => {
      disposed = true;
      locationEffectActiveRef.current = false;
      if (permissionStatus) permissionStatus.onchange = null;
      clearLocationWatches();
    };
  }, [startLiveLocation]);

  useEffect(() => {
    let active = true;
    getAlerts().then((items) => {
      if (active) setAlerts(items);
    }).catch((error: unknown) => {
      console.error("No se pudieron cargar las señales del Radar.", error);
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, []);

  const nearby = useMemo(() => alerts.map((alert) => ({
    alert,
    distance: distanceOrigin ? distanceKm(alert.coordinates.lat, alert.coordinates.lng, distanceOrigin.lat, distanceOrigin.lng) : null,
  })), [alerts, distanceOrigin]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es-CO");
    return nearby.filter(({ alert, distance }) => {
      const searchable = `${alert.name} ${alert.location} ${alert.description}`.toLocaleLowerCase("es-CO");
      return (isGlobal || (distance !== null && distance <= radius))
        && (status === "all" || alert.status === status)
        && (species === "all" || alert.species === species)
        && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [isGlobal, nearby, query, radius, species, status]);

  const selectedItem = filtered.find(({ alert }) => alert.id === selectedId) ?? null;
  const selected = selectedItem?.alert ?? null;
  const selectedDistance = selectedItem?.distance ?? null;
  const activeFilters = Number(status !== "all") + Number(species !== "all") + Number(!isGlobal && radius !== 10) + Number(query.trim().length > 0);
  const requestMapLocation = () => {
    setLocationNotice(null);
    startLiveLocation({ centerMap: true });
    requestLocation(false);
  };
  const locationMessage = locationNotice
    ?? (locationStatus === "denied"
      ? locationPermissionMessage
      : locationStatus === "failed" || locationStatus === "unavailable"
        ? "No se pudo obtener la ubicación. Revisa los permisos de Chrome y los Servicios de ubicación de Windows."
        : null);
  const resetFilters = () => {
    navigate({ to: "/radar", search: {}, replace: true });
    setStatus("all");
    setSpecies("all");
    setRadius(10);
    setSelectedId(null);
  };
  const list = [...filtered].sort((a, b) => (a.distance ?? Number.POSITIVE_INFINITY) - (b.distance ?? Number.POSITIVE_INFINITY));

  return (
    <AppShell fullBleed>
      <div className="relative h-[calc(100vh-4rem)] min-h-[32rem] gap-3 bg-[#f7f8fc] p-3 dark:bg-[#090d1a] lg:flex">
        <div className={`relative h-full min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm dark:border-white/10 ${view === "list" ? "hidden md:block" : ""}`}>
          <ClientOnly fallback={<div className="h-full w-full animate-pulse bg-muted" />}>
            <Suspense fallback={<div className="h-full w-full animate-pulse bg-muted" />}>
              <PetMap
                alerts={filtered.map(({ alert }) => alert)}
                center={selectedItem?.alert.coordinates ?? territory.center}
                radiusKm={radius}
                global={isGlobal}
                userLocation={liveUserLocation}
                locationAccuracy={locationAccuracy}
                locationCenterRequest={locationCenterRequest}
                onRequestLocation={requestMapLocation}
                zoom={isGlobal ? 2 : 13}
                selectedId={selectedId}
                onSelect={(alert) => setSelectedId(alert.id)}
                hoverId={hoveredId}
                onHover={setHoveredId}
              />
            </Suspense>
          </ClientOnly>

          <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] mx-auto flex max-w-3xl flex-col gap-2">
            <label className="glass pointer-events-auto flex items-center gap-2 rounded-2xl px-3 py-2 shadow-soft md:hidden">
              <Icon icon={faMagnifyingGlass} className="text-muted-foreground" />
              <input
                aria-label="Buscar mascota, barrio o sector"
                placeholder="Buscar mascota, barrio o sector"
                value={query}
                onChange={(event) => navigate({ to: "/radar", search: event.target.value.trim() ? { q: event.target.value } : {}, replace: true })}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </label>
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <div className="glass hidden items-center gap-1 rounded-2xl p-1 shadow-soft md:flex">
                {STATUS_ORDER.map((item) => (
                  <button
                    key={item}
                    onClick={() => setStatus(status === item ? "all" : item)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${status === item ? "bg-card shadow-soft" : "hover:bg-card/70"}`}
                    style={status === item ? { color: STATUS_COLOR[item] } : undefined}
                  >
                    {STATUS_LABEL[item]}
                  </button>
                ))}
              </div>
              <div className={`glass hidden items-center gap-1 rounded-2xl p-1 shadow-soft md:flex ${isGlobal ? "!hidden" : ""}`}>
                <Icon icon={faSliders} className="mx-2 text-muted-foreground" />
                {RADII.map((item) => (
                  <button key={item} onClick={() => setRadius(item)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${radius === item ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{item} km</button>
                ))}
              </div>
              <div className="glass hidden items-center gap-1 rounded-2xl p-1.5 shadow-soft md:flex">
                {(["all", "dog", "cat", "other"] as const).map((item) => (
                  <button key={item} onClick={() => setSpecies(item)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${species === item ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                    {item === "all" ? "Todas" : SPECIES_LABEL[item]}
                  </button>
                ))}
              </div>
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <button className="glass flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold shadow-soft md:hidden">
                    <Icon icon={faSliders} /> Filtros {activeFilters > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-primary-foreground">{activeFilters}</span>}
                  </button>
                </SheetTrigger>
                <SheetContent side="bottom" className="rounded-t-3xl p-5">
                  <SheetTitle className="text-left">Filtrar señales</SheetTitle>
                  <FilterChoices status={status} setStatus={setStatus} species={species} setSpecies={setSpecies} radius={radius} setRadius={setRadius} global={isGlobal} />
                  {activeFilters > 0 && <button onClick={resetFilters} className="mt-4 w-full rounded-xl bg-muted py-3 text-sm font-bold">Limpiar filtros</button>}
                </SheetContent>
              </Sheet>
              {activeFilters > 0 && (
                <button onClick={resetFilters} className="glass rounded-xl px-3 py-2 text-xs font-bold shadow-soft">Limpiar filtros</button>
              )}
              <div className="glass ml-auto flex rounded-xl p-1 shadow-soft md:hidden">
                {(["map", "list"] as const).map((item) => (
                  <button key={item} onClick={() => setView(item)} className={`rounded-lg px-3 py-2 text-xs font-bold ${view === item ? "bg-card shadow-soft" : "text-muted-foreground"}`}>
                    {item === "map" ? "Mapa" : "Lista"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {locationMessage && (
            <div className="pointer-events-none absolute inset-x-3 bottom-14 z-[500] flex justify-center">
              <p role="status" className="glass pointer-events-auto max-w-xl rounded-xl px-3 py-2 text-xs text-muted-foreground shadow-soft">
                {locationMessage}
              </p>
            </div>
          )}
        </div>

        <aside className={`z-[600] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0f172a] sm:p-5 lg:static lg:block ${panelCollapsed ? "lg:w-12 lg:p-2" : "lg:w-[23rem]"} ${view === "list" || selected ? "absolute inset-x-3 bottom-3 max-h-[68%] lg:relative lg:inset-auto lg:max-h-none" : "hidden lg:block"}`}>
          <button type="button" onClick={() => setPanelCollapsed((value) => !value)} aria-label={panelCollapsed ? "Expandir panel" : "Colapsar panel"} className="ml-auto hidden h-8 w-8 place-items-center rounded-lg border bg-card text-muted-foreground shadow-soft transition hover:bg-muted lg:grid"><Icon icon={panelCollapsed ? faChevronLeft : faChevronRight} /></button>
          {!panelCollapsed && (
            loadError ? (
              <StateBox kind="error" title="No cargaron las señales" text="Intenta recargar la página para volver a consultar el Radar." />
            ) : selected ? (
              <Detail alert={selected} distance={selectedDistance} onClose={() => setSelectedId(null)} />
            ) : (
              <Summary items={list} radius={radius} territoryName={territory.name} global={isGlobal} status={status} onPick={(alert) => setSelectedId(alert.id)} onStatus={(next) => setStatus(status === next ? "all" : next)} onHover={setHoveredId} />
            )
          )}
        </aside>
      </div>
    </AppShell>
  );
}

function FilterChoices({
  status, setStatus, species, setSpecies, radius, setRadius,
  global,
}: {
  status: StatusFilter;
  setStatus: (value: StatusFilter) => void;
  species: SpeciesFilter;
  setSpecies: (value: SpeciesFilter) => void;
  radius: number;
  setRadius: (value: number) => void;
  global: boolean;
}) {
  return (
    <div className="mt-5 space-y-5">
      <FilterGroup title="Estado">
        {(["all", ...STATUS_ORDER] as const).map((item) => <FilterButton key={item} active={status === item} onClick={() => setStatus(item)}>{item === "all" ? "Todos" : STATUS_LABEL[item]}</FilterButton>)}
      </FilterGroup>
      <FilterGroup title="Especie">
        {(["all", "dog", "cat", "other"] as const).map((item) => <FilterButton key={item} active={species === item} onClick={() => setSpecies(item)}>{item === "all" ? "Todas" : SPECIES_LABEL[item]}</FilterButton>)}
      </FilterGroup>
      {!global && <FilterGroup title="Distancia">
        {RADII.map((item) => <FilterButton key={item} active={radius === item} onClick={() => setRadius(item)}>{item} km</FilterButton>)}
      </FilterGroup>}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h3 className="mb-2 text-sm font-bold">{title}</h3><div className="flex flex-wrap gap-2">{children}</div></section>;
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`rounded-xl px-3 py-2 text-xs font-bold ${active ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{children}</button>;
}

function Summary({
  items, radius, territoryName, global, status, onPick, onStatus, onHover,
}: {
  items: Array<{ alert: PetAlert; distance: number | null }>;
  radius: number;
  territoryName: string;
  global: boolean;
  status: StatusFilter;
  onPick: (alert: PetAlert) => void;
  onStatus: (status: StatusFilter) => void;
  onHover?: (id: string | null) => void;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{global ? territoryName : `${territoryName} · Radio de ${radius} km`}</p>
      <h2 className="mt-1 text-2xl font-extrabold">{items.length} {items.length === 1 ? "señal" : "señales"}</h2>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {STATUS_ORDER.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onStatus(item)}
            className={`rounded-2xl border p-3 text-left shadow-soft transition hover:-translate-y-0.5 ${
              item === "lost" ? "border-rose-500/25 hover:bg-rose-500/5" :
                item === "sighted" ? "border-amber-500/25 hover:bg-amber-500/5" :
                  "border-emerald-500/25 hover:bg-emerald-500/5"
            } ${status === item ? "ring-2 ring-offset-1 ring-offset-white dark:ring-offset-[#0f172a]" : ""}`}
            style={status === item ? { outlineColor: STATUS_COLOR[item], boxShadow: `0 0 0 2px ${STATUS_COLOR[item]}33` } : undefined}
          >
            <div className="text-xl font-extrabold" style={{ color: STATUS_COLOR[item] }}>{items.filter(({ alert }) => alert.status === item).length}</div>
            <div className="text-[11px] text-muted-foreground">{STATUS_LABEL[item]}</div>
          </button>
        ))}
      </div>
      <h3 className="mt-6 text-sm font-bold">Más cercano</h3>
      {items.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed p-5 text-center">
          <p className="font-bold">Aún no hay señales aquí</p>
          <p className="mt-1 text-xs text-muted-foreground">Prueba otro radio o territorio, o publica un reporte para ayudar a tu comunidad.</p>
          <Link to="/report" className="mt-3 inline-flex rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">Reportar una mascota</Link>
        </div>
      ) : (
        <ul className="mt-2 space-y-1 pb-24">
          {items.map(({ alert, distance }) => (
            <li key={alert.id}>
              <button onClick={() => onPick(alert)} onMouseEnter={() => onHover?.(alert.id)} onMouseLeave={() => onHover?.(null)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-card">
                <PetPhoto src={alert.photo} alt="" className="h-11 w-11 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{alert.name}</div>
                  <div className="text-xs text-muted-foreground">{STATUS_LABEL[alert.status]} · {alert.location}</div>
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{global ? distance === null ? "Global" : `${distance} km` : `${distance ?? "—"} km`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Detail({ alert, distance, onClose }: { alert: PetAlert; distance: number | null; onClose: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={onClose} className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><Icon icon={faArrowLeft} /> Volver a la lista</button>
        <button onClick={onClose} aria-label="Cerrar detalle" className="grid h-8 w-8 place-items-center rounded-full hover:bg-muted"><Icon icon={faXmark} /></button>
      </div>
      <PetPhoto src={alert.photo} alt={alert.name} className="mt-3 aspect-[4/3] w-full rounded-3xl object-cover shadow-soft" />
      <div className="mt-4 flex items-center justify-between gap-2">
        <h2 className="truncate text-2xl font-extrabold">{alert.name}</h2>
        <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color: STATUS_COLOR[alert.status], backgroundColor: `color-mix(in srgb, ${STATUS_COLOR[alert.status]} 14%, transparent)` }}>{STATUS_LABEL[alert.status]}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{SPECIES_LABEL[alert.species]} · <Icon icon={faLocationDot} className="text-coral" /> {alert.location} · {distance === null ? "Distancia no disponible" : `${distance} km`}</p>
      <p className="mt-3 text-sm">{alert.description}</p>
      <p className="mt-3 text-xs text-muted-foreground">{relativeDate(alert.createdAt)} · {colombiaDate(alert.createdAt)}</p>
      <Link to="/alerts/$id" params={{ id: alert.id }} className="mt-5 block rounded-xl bg-primary px-4 py-3 text-center text-sm font-bold text-primary-foreground">Ver detalle</Link>
      <Link to="/report" search={{ lat: alert.coordinates.lat, lng: alert.coordinates.lng }} className="mt-2 block rounded-xl border px-4 py-3 text-center text-sm font-bold">Reportar en este punto</Link>
    </div>
  );
}
