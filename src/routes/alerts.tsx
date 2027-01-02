import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AlertCard } from "@/components/AlertCard";
import { useTerritory } from "@/contexts/TerritoryContext";
import { ALERTS_CHANGE_EVENT, distanceKm, getAlertPublicCoordinates, getPublicAlerts } from "@/services/alertsService";
import type { AlertStatus, PetAlert, Species } from "@/types/alerts";

export const Route = createFileRoute("/alerts")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const query = search["q"];
    return typeof query === "string" ? { q: query } : {};
  },
  head: () => ({
    meta: [
      { title: "Alertas de mascotas — PawFinds" },
      { name: "description", content: "Explora alertas de mascotas perdidas, encontradas y avistamientos." },
      { property: "og:title", content: "Alertas de mascotas — PawFinds" },
      { property: "og:description", content: "Ayúdanos a reunir a las mascotas con sus familias." },
    ],
  }),
  component: AlertsPage,
});

type StatusFilter = AlertStatus | "all";
type SpeciesFilter = Species | "all";
type SortOrder = "nearby" | "recent" | "urgent";

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: "Todas",
  lost: "Perdidas",
  sighted: "Avistadas",
  found: "Encontradas",
};
const SPECIES_LABEL: Record<SpeciesFilter, string> = {
  all: "Todas",
  dog: "Perro",
  cat: "Gato",
  other: "Otro",
};
const URGENCY_RANK = { low: 0, medium: 1, high: 2, critical: 3 } as const;

function AlertsPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { territory, userCoordinates } = useTerritory();
  const [alerts, setAlerts] = useState<PetAlert[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [species, setSpecies] = useState<SpeciesFilter>("all");
  const [sort, setSort] = useState<SortOrder>("nearby");
  const { q } = Route.useSearch();
  const center = userCoordinates ?? territory.center;
  const normalizedQuery = (q ?? "").trim().toLocaleLowerCase("es-CO");

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getPublicAlerts().then((items) => {
        if (active) {
          setAlerts(items);
          setLoadError(false);
        }
      }).catch((error: unknown) => {
        console.error("No se pudieron cargar las alertas.", error);
        if (active) setLoadError(true);
      });
    };
    refresh();
    window.addEventListener(ALERTS_CHANGE_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(ALERTS_CHANGE_EVENT, refresh);
    };
  }, []);

  const list = useMemo(() => {
    const filtered = alerts.map((alert) => ({
      alert,
      distance: center ? distanceKm(center, getAlertPublicCoordinates(alert)) : null,
    })).filter(({ alert, distance }) => {
      const searchable = `${alert.name} ${alert.location} ${alert.description} ${alert.authorName}`.toLocaleLowerCase("es-CO");
      const matchesTerritory = territory.id === "world" || (distance !== null && distance <= 50);
      return matchesTerritory
        && (status === "all" || alert.status === status)
        && (species === "all" || alert.species === species)
        && (!normalizedQuery || searchable.includes(normalizedQuery));
    });

    return filtered.sort((left, right) => {
      if (sort === "recent") return right.alert.createdAt.localeCompare(left.alert.createdAt);
      if (sort === "urgent") return URGENCY_RANK[right.alert.urgency] - URGENCY_RANK[left.alert.urgency]
        || right.alert.createdAt.localeCompare(left.alert.createdAt);
      return (left.distance ?? Number.POSITIVE_INFINITY) - (right.distance ?? Number.POSITIVE_INFINITY)
        || right.alert.createdAt.localeCompare(left.alert.createdAt);
    });
  }, [alerts, center, normalizedQuery, sort, species, status, territory.id]);

  return (
    <AppShell>
      {pathname !== "/alerts" ? (
        <Outlet />
      ) : (
        <div className="pb-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Alertas</h1>
              <p className="text-muted-foreground">{list.length} {list.length === 1 ? "mascota necesita" : "mascotas necesitan"} tu ayuda · {territory.name}</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              Ordenar
              <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)} className="rounded-xl border bg-card px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-violet-500/30">
                <option value="nearby">Más cercanas</option>
                <option value="recent">Más recientes</option>
                <option value="urgent">Urgentes</option>
              </select>
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1" aria-label="Filtrar por estado">
              {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((value) => (
                <button key={value} type="button" onClick={() => setStatus(value)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${status === value ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>
                  {STATUS_LABEL[value]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1" aria-label="Filtrar por especie">
              {(Object.keys(SPECIES_LABEL) as SpeciesFilter[]).map((value) => (
                <button key={value} type="button" onClick={() => setSpecies(value)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${species === value ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>
                  {SPECIES_LABEL[value]}
                </button>
              ))}
            </div>
          </div>
          {loadError ? (
            <p role="alert" className="mt-8 rounded-2xl border bg-card p-6 text-center text-muted-foreground">
              No se pudieron cargar las alertas. Inténtalo de nuevo más tarde.
            </p>
          ) : list.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {list.map(({ alert, distance }) => (
                <AlertCard key={alert.id} alert={alert} distanceKm={distance} />
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-2xl border bg-card p-6 text-center text-muted-foreground">
              No encontramos alertas con esos criterios.
            </p>
          )}
        </div>
      )}
    </AppShell>
  );
}
