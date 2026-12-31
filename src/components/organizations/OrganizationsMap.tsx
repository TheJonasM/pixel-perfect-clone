import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin } from "lucide-react";
import type { Organization } from "@/types/organizations";
import { accentStyle, CATEGORY_META, orgAccent, OrgImage } from "./shared";

type MapState = { L: typeof Leaflet; map: Leaflet.Map };
type Pin = { org: Organization; marker: Leaflet.Marker; element: HTMLDivElement };

const LA_CEJA: [number, number] = [6.0269, -75.4281];

const hudClass =
  "border border-white/60 bg-white/90 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/85";

/** Map canvas plus a docked bar for the selected ally, meant to sit inside one panel. */
export function OrganizationsMap({ organizations, safePointView, hoveredOrgId, selectedOrgId, onSelect, onOpen }: {
  organizations: Organization[];
  safePointView: boolean;
  hoveredOrgId: string | null;
  selectedOrgId: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<MapState | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [error, setError] = useState("");
  const fitRef = useRef<() => void>(() => {});
  const fitPendingRef = useRef(true);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    let active = true;
    let map: Leaflet.Map | undefined;
    let observer: ResizeObserver | undefined;
    void import("leaflet").then(({ default: L }) => {
      const container = containerRef.current;
      if (!active || !container) return;
      map = L.map(container, { scrollWheelZoom: false, zoomControl: false }).setView(LA_CEJA, 14);
      L.control.zoom({ position: "topright" }).addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);
      observer = new ResizeObserver(() => {
        map?.invalidateSize({ animate: false });
        // Bounds cannot be fitted while the map is hidden (mobile list view).
        if (fitPendingRef.current) fitRef.current();
      });
      observer.observe(container);
      setState({ L, map });
    }).catch((reason: unknown) => {
      console.error("No se pudo cargar el mapa de aliados.", reason);
      if (active) setError("No pudimos cargar el mapa.");
    });
    return () => {
      active = false;
      observer?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const { L, map } = state;
    const next = organizations.map((org) => {
      const element = document.createElement("div");
      const marker = L.marker([org.coordinates.lat, org.coordinates.lng], {
        icon: L.divIcon({ html: element, className: "", iconSize: [0, 0] }),
        title: `${org.name} · ${org.rating.toFixed(1)}`,
      }).addTo(map);
      marker.on("click", () => selectRef.current(org.id));
      return { org, marker, element };
    });
    setPins(next);

    fitRef.current = () => {
      const container = containerRef.current;
      fitPendingRef.current = !container?.clientWidth;
      if (fitPendingRef.current) return;
      map.invalidateSize({ animate: false });
      if (organizations.length === 0) {
        map.setView(LA_CEJA, 14, { animate: false });
        return;
      }
      // Extra top padding: pins rise above their coordinate and the badge sits there.
      map.fitBounds(
        L.latLngBounds(organizations.map((org) => [org.coordinates.lat, org.coordinates.lng])),
        { paddingTopLeft: [44, 90], paddingBottomRight: [60, 32], maxZoom: 16, animate: false },
      );
    };
    fitRef.current();

    return () => {
      next.forEach((pin) => pin.marker.remove());
    };
  }, [state, organizations]);

  useEffect(() => {
    pins.forEach(({ org, marker }) => {
      marker.setZIndexOffset(org.id === hoveredOrgId ? 2000 : org.id === selectedOrgId ? 1000 : 0);
    });
  }, [pins, hoveredOrgId, selectedOrgId]);

  const selected = organizations.find((org) => org.id === selectedOrgId);

  return (
    <>
      <div className="relative isolate z-0">
        <div className="relative z-0 h-[520px] w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10">
          {/* Keep this className constant: React would otherwise erase the classes Leaflet adds. */}
          <div ref={containerRef} aria-label="Mapa de aliados en La Ceja" className="h-full w-full" />
        </div>

        {pins.map(({ org, element }) => {
          const Icon = CATEGORY_META[org.category].icon;
          const accent = orgAccent(org, safePointView);
          const active = org.id === hoveredOrgId || org.id === selectedOrgId;
          return createPortal(
            <span style={accentStyle(accent)} className={`pf-org-pin ${active ? "pf-org-pin-active" : ""}`}>
              <span className="pf-org-pin-body">
                {accent === "emergency" ? <span className="pf-org-pin-halo" /> : null}
                <span className="pf-org-pin-ring" />
                <span className="pf-org-pin-head"><Icon className="h-4 w-4" /></span>
              </span>
            </span>,
            element,
            org.id,
          );
        })}

        {error ? <p role="alert" className="absolute inset-x-3 top-14 z-10 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200">{error}</p> : null}

        <p className={`${hudClass} absolute left-3 top-3 z-10 rounded-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100`}>
          La Ceja · {organizations.length} {organizations.length === 1 ? "aliado visible" : "aliados visibles"}
        </p>

        {/* Sits right under Leaflet's zoom control. */}
        <button type="button" aria-label="Centrar mapa" onClick={() => fitRef.current()} className={`${hudClass} absolute right-[11px] top-[86px] z-10 grid h-[34px] w-[34px] place-items-center rounded-lg text-slate-700 transition hover:bg-white dark:text-slate-100 dark:hover:bg-slate-800`}>
          <LocateFixed className="h-4 w-4" />
        </button>
      </div>

      <div aria-live="polite" className="flex h-16 items-center gap-3 px-2 pt-2">
        {selected ? (
          <>
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
              <OrgImage key={selected.id} org={selected} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{selected.name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{selected.address}</p>
            </div>
            <button type="button" onClick={() => onOpen(selected.id)} className="shrink-0 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90">
              Ver ficha
            </button>
          </>
        ) : (
          <p className="flex w-full items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-4 w-4 text-violet-500" /> Selecciona un pin o una tarjeta para ver el aliado
          </p>
        )}
      </div>
    </>
  );
}
