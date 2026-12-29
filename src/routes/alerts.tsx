import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AlertCard } from "@/components/AlertCard";
import { pinsForCenter, type Status } from "@/lib/data";
import { useTerritory } from "@/contexts/TerritoryContext";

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

function AlertsPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [tab, setTab] = useState<"all" | Status>("all");
  const { territory, userCoordinates } = useTerritory();
  const center = territory.id === "world" ? userCoordinates : territory.center;
  const alerts = useMemo(() => pinsForCenter(center), [center]);
  const { q } = Route.useSearch();
  const search = (q ?? "").trim().toLocaleLowerCase("es-CO");
  const list = alerts.filter((alert) => {
    const matchesTab = tab === "all" || alert.status === tab;
    const searchable = `${alert.title} ${alert.subtitle} ${alert.description} ${alert.authorName}`.toLocaleLowerCase("es-CO");
    const matchesTerritory = territory.id === "world" || (alert.distanceKm !== null && alert.distanceKm <= 50);
    return matchesTerritory && matchesTab && (!search || searchable.includes(search));
  });
  const labels: Record<"all" | Status, string> = {
    all: "Todas",
    pending: "Pendientes",
    active: "Activas",
    reunited: "Reunidas",
  };
  return (
    <AppShell>
      {pathname !== "/alerts" ? (
        <Outlet />
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Alertas</h1>
              <p className="text-muted-foreground">{list.length} {list.length === 1 ? "mascota necesita" : "mascotas necesitan"} tu ayuda · {territory.name}</p>
            </div>
            <div className="flex gap-1 rounded-2xl bg-muted p-1">
              {(["all", "pending", "active", "reunited"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${tab === t ? "bg-card shadow-soft" : "text-muted-foreground"}`}>{labels[t]}</button>
              ))}
            </div>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {list.map((p) => <AlertCard key={p.id} pin={p} />)}
          </div>
          {list.length === 0 && (
            <p className="mt-8 rounded-2xl border bg-card p-6 text-center text-muted-foreground">
              No encontramos alertas con esos criterios.
            </p>
          )}
        </>
      )}
    </AppShell>
  );
}
