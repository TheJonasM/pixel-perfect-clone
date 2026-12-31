import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Maximize2, Minimize2 } from "lucide-react";
import type { PetGpsDevice } from "@/types/pets";

type MapState = { L: typeof Leaflet; map: Leaflet.Map };
type Layers = { marker: Leaflet.Marker; zone: Leaflet.Circle | undefined; trail: Leaflet.Polyline[] };

const MOVE_STEPS = 24;
const MOVE_INTERVAL_MS = 90;
const WAVE_MS = 2200;
const TRAIL_SEGMENTS = 12;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const between = (from: [number, number], to: [number, number], t: number): [number, number] => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
];

// Coral (#F43F5E) to violet (#8B5CF6), one solid color per trail segment.
const trailColor = (t: number) =>
  `rgb(${Math.round(244 - 105 * t)}, ${Math.round(63 + 29 * t)}, ${Math.round(94 + 152 * t)})`;

const hudClass =
  "rounded-2xl border border-white/60 bg-white/80 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75";

export function PetGpsMap({ gps, photoUrl, name, rescue, simulationRun, expanded, onToggleExpanded }: {
  gps: PetGpsDevice;
  photoUrl: string;
  name: string;
  rescue: boolean;
  simulationRun: number;
  expanded: boolean;
  onToggleExpanded: () => void;
}) {
  const { lastLat, lastLng, status } = gps;
  const { enabled, centerLat, centerLng, radiusMeters } = gps.safeZone;
  const containerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<Layers | null>(null);
  const initialCenter = useRef<[number, number]>([lastLat, lastLng]);
  const positionRef = useRef<[number, number]>([lastLat, lastLng]);
  const runRef = useRef(simulationRun);
  const [position, setPosition] = useState<[number, number]>([lastLat, lastLng]);
  const [state, setState] = useState<MapState | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let map: Leaflet.Map | undefined;
    let observer: ResizeObserver | undefined;
    void import("leaflet").then(({ default: L }) => {
      const container = containerRef.current;
      if (!active || !container) return;
      map = L.map(container, { scrollWheelZoom: false, zoomControl: false }).setView(initialCenter.current, 16);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);
      observer = new ResizeObserver(() => map?.invalidateSize({ animate: false }));
      observer.observe(container);
      setState({ L, map });
    }).catch((reason: unknown) => {
      console.error("No se pudo cargar el mapa privado.", reason);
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
    const group = L.layerGroup().addTo(map);

    const zone = enabled
      ? L.circle([centerLat, centerLng], { radius: radiusMeters, color: "#8B5CF6", weight: 2, fillColor: "#8B5CF6", fillOpacity: 0.12 }).addTo(group)
      : undefined;
    const trail = rescue
      ? Array.from({ length: TRAIL_SEGMENTS }, (_, index) =>
          L.polyline([], { color: trailColor(index / (TRAIL_SEGMENTS - 1)), weight: 4, dashArray: "2 8" }).addTo(group))
      : [];

    // Built with DOM nodes so stored names and photo URLs are never parsed as HTML.
    const pin = document.createElement("div");
    pin.className = rescue ? "pf-pet-pin pf-pet-pin-alert" : "pf-pet-pin";
    const image = document.createElement("img");
    image.src = photoUrl;
    image.alt = name;
    pin.append(image);
    const marker = L.marker(positionRef.current, {
      icon: L.divIcon({ html: pin, className: "", iconSize: [48, 48], iconAnchor: [24, 24] }),
      title: name,
    }).addTo(group);
    layersRef.current = { marker, zone, trail };

    let frame = 0;
    if (rescue && !prefersReducedMotion()) {
      const wave = L.circle(positionRef.current, { radius: 1, color: "#F43F5E", weight: 2, fillColor: "#F43F5E", interactive: false }).addTo(group);
      const reach = Math.max(120, radiusMeters * 0.7);
      const animate = (time: number) => {
        const progress = (time % WAVE_MS) / WAVE_MS;
        wave.setLatLng(marker.getLatLng());
        wave.setRadius(1 + reach * progress);
        wave.setStyle({ opacity: 0.8 * (1 - progress), fillOpacity: 0.2 * (1 - progress) });
        frame = window.requestAnimationFrame(animate);
      };
      frame = window.requestAnimationFrame(animate);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      layersRef.current = null;
      group.remove();
    };
  }, [state, enabled, centerLat, centerLng, radiusMeters, rescue, photoUrl, name]);

  // Walks the pin to its latest position; a new simulation run replays from the zone center.
  useEffect(() => {
    const replay = runRef.current !== simulationRun;
    runRef.current = simulationRun;
    const from: [number, number] = replay ? [centerLat, centerLng] : positionRef.current;
    const to: [number, number] = [lastLat, lastLng];
    const move = (point: [number, number]) => {
      positionRef.current = point;
      setPosition(point);
    };
    if (prefersReducedMotion() || (from[0] === to[0] && from[1] === to[1])) {
      move(to);
      return;
    }
    let step = 0;
    move(from);
    const timer = window.setInterval(() => {
      step += 1;
      move(between(from, to, step / MOVE_STEPS));
      if (step >= MOVE_STEPS) window.clearInterval(timer);
    }, MOVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [lastLat, lastLng, simulationRun, centerLat, centerLng]);

  useEffect(() => {
    if (!state) return;
    const bounds = state.L.latLng(centerLat, centerLng).toBounds(radiusMeters * 2);
    state.map.fitBounds(bounds.extend([lastLat, lastLng]), { padding: [30, 30], maxZoom: 17, animate: false });
  }, [state, lastLat, lastLng, centerLat, centerLng, radiusMeters]);

  // Runs on mount (the GPS tab remounts the map) and on every expand/restore.
  useEffect(() => {
    if (!state) return;
    const { map } = state;
    const sync = () => {
      map.invalidateSize({ animate: false });
      map.panTo(positionRef.current, { animate: !prefersReducedMotion() });
    };
    sync();
    const timer = window.setTimeout(sync, 320);
    return () => window.clearTimeout(timer);
  }, [state, expanded]);

  const distance = state ? Math.round(state.L.latLng(centerLat, centerLng).distanceTo(position)) : 0;
  const outside = enabled && distance > radiusMeters;

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;
    layers.marker.setLatLng(position);
    layers.trail.forEach((segment, index) => {
      segment.setLatLngs([
        between([centerLat, centerLng], position, index / TRAIL_SEGMENTS),
        between([centerLat, centerLng], position, (index + 1) / TRAIL_SEGMENTS),
      ]);
    });
    const color = outside ? "#EF4444" : "#8B5CF6";
    layers.zone?.setStyle({ color, fillColor: color });
    layers.zone?.getElement()?.classList.toggle("pf-zone-alert", outside);
  }, [state, position, outside, enabled, centerLat, centerLng, radiusMeters, rescue, photoUrl, name]);

  if (error) return <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-400/10 dark:text-rose-200">{error}</p>;

  const online = status === "online";
  const dot = rescue ? "bg-[#F43F5E]" : online ? "bg-emerald-500" : "bg-slate-400";

  return (
    <div className="relative isolate">
      <div className={`relative isolate z-0 h-[440px] w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 sm:h-[500px] ${expanded ? "lg:h-[640px]" : ""}`}>
        {/* Keep this className constant: React would otherwise erase the classes Leaflet adds. */}
        <div ref={containerRef} aria-label={`Mapa privado de ${name}`} className="h-full w-full" />
      </div>

      <p className={`${hudClass} absolute left-3 top-3 z-10 flex items-center gap-2 px-3 py-2 text-[11px] font-extrabold tracking-wide text-slate-800 dark:text-slate-100`}>
        <span aria-hidden="true" className="relative inline-flex h-2 w-2">
          {online || rescue ? <span className={`gps-signal-ping absolute inset-0 rounded-full ${dot}`} /> : null}
          <span className={`relative h-2 w-2 rounded-full ${dot}`} />
        </span>
        {online ? "SEÑAL EN VIVO" : "SIN SEÑAL"}
      </p>

      <button type="button" aria-pressed={expanded} onClick={onToggleExpanded} className={`${hudClass} absolute right-3 top-3 z-10 hidden items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-white dark:text-slate-100 dark:hover:bg-slate-800 lg:inline-flex`}>
        {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        {expanded ? "Restablecer" : "Expandir"}
      </button>

      <div className={`${hudClass} absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-5rem)] flex-wrap items-center gap-3 px-3 py-2`}>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Desde la Zona Segura
          <strong className={`block text-base tabular-nums ${outside ? "text-rose-600 dark:text-rose-300" : "text-slate-900 dark:text-white"}`}>
            {distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${distance} m`}
          </strong>
        </p>
        <button type="button" onClick={() => state?.map.setView(position, 17)} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-3 py-2 text-xs font-bold text-white transition hover:opacity-90">
          <LocateFixed className="h-3.5 w-3.5" /> Centrar en mascota
        </button>
      </div>
    </div>
  );
}
