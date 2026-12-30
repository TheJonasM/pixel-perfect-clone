import { useCallback, useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { faCrosshairs, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { PetPhoto } from "@/components/PetPhoto";
import { getAlertPublicCoordinates } from "@/services/alertsService";
import type { Coordinates, PetAlert } from "@/types/alerts";

const STATUS_META = {
  lost: { label: "Perdida", color: "#F43F5E" },
  sighted: { label: "Avistada", color: "#F59E0B" },
  found: { label: "Encontrada", color: "#10B981" },
} as const;

function alertIcon(alert: PetAlert, selected: boolean) {
  const { color, label } = STATUS_META[alert.status];
  const age = Date.now() - new Date(alert.createdAt).getTime();
  const recent = alert.status === "lost" && age >= 0 && age < 86_400_000;
  const index = alert.id.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const speciesPath = alert.species === "dog"
    ? '<path d="M5 5 2 2v8a8 8 0 0 0 5 7v3h4v-3h3v3h4v-4a8 8 0 0 0 4-7V5l-4 3-4-2H9L5 5Zm3 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm8 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/>'
    : alert.species === "cat"
      ? '<path d="m3 2 6 4h6l6-4v9a9 9 0 0 1-18 0V2Zm5 8a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/>'
      : '<path d="M12 3.5c-1.6 0-2.8 1.8-2.8 4s1.2 4 2.8 4 2.8-1.8 2.8-4-1.2-4-2.8-4ZM5.2 8.5c-1.4 0-2.4 1.5-2.4 3.3s1 3.2 2.4 3.2 2.4-1.5 2.4-3.2-1-3.3-2.4-3.3Zm13.6 0c-1.4 0-2.4 1.5-2.4 3.3s1 3.2 2.4 3.2 2.4-1.5 2.4-3.2-1-3.3-2.4-3.3Zm-9.8 8c-2.1 0-4.3 2-4.3 4.1 0 1.4 1 2.4 2.3 2.4 1.8 0 2.6-1.4 5-1.4s3.2 1.4 5 1.4c1.3 0 2.3-1 2.3-2.4 0-2.1-2.2-4.1-4.3-4.1-1.2 0-1.9.6-3 .6s-1.8-.6-3-.6Z"/>';
  const size = selected ? 52 : 44;
  const statusBadge = alert.status === "sighted"
    ? '<span class="pf-marker-status-badge pf-marker-status-sighted" aria-label="Avistada">!</span>'
    : alert.status === "found"
      ? '<span class="pf-marker-status-badge pf-marker-status-found" aria-label="Encontrada"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Zm2 1v7h2v-6h10v6h2v-7l-8-7-8 7Z"/></svg></span>'
      : "";
  return L.divIcon({
    className: "",
    iconSize: [size, size + 10],
    iconAnchor: [size / 2, size + 7],
    html: `<div class="pf-marker pf-marker-${alert.status} ${selected ? "pf-marker-selected" : ""} ${recent ? "pf-marker-recent" : ""}" style="--pf-float-delay:${(index % 7) * 0.17}s" data-tooltip="${escapeHtml(alert.name)} · ${label}">
      ${alert.status === "lost" ? '<span class="pawfinds-pin-ripple" aria-hidden="true"></span>' : ""}
      <span class="pf-marker-ring" style="--pf-ring:${color}">
        <span class="pf-marker-photo"><svg viewBox="0 0 24 24" aria-hidden="true">${speciesPath}</svg>${alert.photo ? `<img src="${escapeHtml(alert.photo)}" alt="" onerror="this.remove()">` : ""}</span>
      </span>
      <span class="pf-marker-pointer" style="--pf-ring:${color}"></span>
      <span class="pf-marker-badge" style="--pf-ring:${color}"><svg viewBox="0 0 24 24" aria-hidden="true">${speciesPath}</svg></span>
      ${statusBadge}
    </div>`,
  });
}

function locationIcon() {
  return L.divIcon({
    className: "",
    iconSize: [64, 42],
    iconAnchor: [32, 33],
    html: '<span class="pf-location-marker-wrap" aria-label="Tu ubicación en vivo"><span class="pf-location-label">Tú</span><span class="pf-location-marker"></span></span>',
  });
}

function UserLocationLayer({
  userLocation,
  locationAccuracy,
}: {
  userLocation: Coordinates | null;
  locationAccuracy: number;
}) {
  const map = useMap();
  const userLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const userLayer = L.layerGroup().addTo(map);
    userLayerRef.current = userLayer;
    return () => {
      map.removeLayer(userLayer);
      userLayerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const userLayer = userLayerRef.current;
    if (!userLayer) return;
    userLayer.clearLayers();
    if (!userLocation) return;

    const position: L.LatLngExpression = [userLocation.lat, userLocation.lng];
    L.circle(position, {
      radius: Math.min(locationAccuracy, 250),
      color: "#2563EB",
      weight: 1,
      fillColor: "#2563EB",
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(userLayer);
    L.marker(position, { icon: locationIcon(), zIndexOffset: 1000 })
      .bindTooltip("Tu ubicación en vivo", { direction: "top" })
      .addTo(userLayer);
  }, [locationAccuracy, userLocation]);

  return null;
}

function clusterIcon(count: number) {
  return L.divIcon({
    className: "",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<span class="pf-cluster">${count}</span>`,
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character] ?? character);
}

function MapView({ center, zoom }: { center: Coordinates; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.6 });
  }, [center.lat, center.lng, map, zoom]);
  return null;
}

function SearchRadarWave({ center, radiusKm }: { center: Coordinates; radiusKm: number }) {
  const map = useMap();
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const radiusMeters = radiusKm * 1000;
    const wave = L.circle([center.lat, center.lng], {
      radius: radiusMeters * 0.05,
      color: "#F43F5E",
      weight: 2,
      opacity: 0.65,
      fillColor: "#F43F5E",
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(map);
    let animationFrame = 0;
    let startedAt: number | null = null;
    const animate = (timestamp: number) => {
      if (startedAt === null) startedAt = timestamp;
      const progress = ((timestamp - startedAt) % 3200) / 3200;
      wave.setRadius(radiusMeters * (0.05 + 0.95 * progress));
      wave.setStyle({ opacity: 0.65 * (1 - progress), fillOpacity: 0.08 * (1 - progress) });
      animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      map.removeLayer(wave);
    };
  }, [center.lat, center.lng, map, radiusKm]);
  return null;
}

function LocationRecenter({
  userLocation,
  request,
}: {
  userLocation: Coordinates | null;
  request: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (request === 0 || !userLocation) return;
    map.flyTo([userLocation.lat, userLocation.lng], 15, { duration: 0.8 });
  }, [map, request, userLocation]);
  return null;
}

function MapControls({
  userLocation,
  onRequestLocation,
}: {
  userLocation: Coordinates | null;
  onRequestLocation: () => void;
}) {
  const map = useMap();
  return (
    <div className="leaflet-bottom leaflet-right">
      <div className="leaflet-control m-3 flex flex-col items-center gap-2">
        <button
          type="button"
          aria-label="Mi ubicación"
          title="Mi ubicación"
          onClick={onRequestLocation}
          className={`grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white/90 shadow-lg backdrop-blur-md transition hover:bg-white dark:border-white/10 dark:bg-slate-900/90 dark:hover:bg-slate-900 ${userLocation ? "text-blue-600 ring-2 ring-blue-500/30 dark:text-blue-400" : "text-slate-600 dark:text-slate-200"}`}
        >
          <Icon icon={faCrosshairs} />
        </button>
        <div className="flex w-10 flex-col divide-y divide-slate-200/80 overflow-hidden rounded-full border border-slate-200/80 bg-white/90 text-slate-700 shadow-lg backdrop-blur-md dark:divide-white/10 dark:border-white/10 dark:bg-slate-900/90 dark:text-slate-100">
          <button type="button" aria-label="Acercar" onClick={() => map.zoomIn()} className="grid h-10 w-10 place-items-center text-lg font-bold transition hover:bg-slate-100 dark:hover:bg-white/10">+</button>
          <button type="button" aria-label="Alejar" onClick={() => map.zoomOut()} className="grid h-10 w-10 place-items-center text-lg font-bold transition hover:bg-slate-100 dark:hover:bg-white/10">−</button>
        </div>
      </div>
    </div>
  );
}

type AlertGroup = { alerts: PetAlert[]; position: Coordinates };

function clusterAlerts(map: L.Map, alerts: PetAlert[]): AlertGroup[] {
  const points = alerts.map((alert) => {
    const coordinates = getAlertPublicCoordinates(alert);
    return { alert, coordinates, point: map.project([coordinates.lat, coordinates.lng], map.getZoom()) };
  });
  const parents = points.map((_, index) => index);
  const find = (index: number): number => {
    if (parents[index] !== index) parents[index] = find(parents[index]!);
    return parents[index]!;
  };
  for (let left = 0; left < points.length; left += 1) {
    for (let right = left + 1; right < points.length; right += 1) {
      if (points[left]!.point.distanceTo(points[right]!.point) <= 52) {
        const leftRoot = find(left);
        const rightRoot = find(right);
        parents[rightRoot] = leftRoot;
      }
    }
  }
  const groups = new Map<number, PetAlert[]>();
  points.forEach(({ alert }, index) => {
    const root = find(index);
    groups.set(root, [...(groups.get(root) ?? []), alert]);
  });
  return Array.from(groups.values(), (group) => ({
    alerts: group,
    position: {
      lat: group.reduce((sum, alert) => sum + getAlertPublicCoordinates(alert).lat, 0) / group.length,
      lng: group.reduce((sum, alert) => sum + getAlertPublicCoordinates(alert).lng, 0) / group.length,
    },
  }));
}

function AlertMarkers({
  alerts,
  selectedId,
  hoverId,
  onSelect,
  onHover,
}: {
  alerts: PetAlert[];
  selectedId: string | null;
  hoverId?: string | null | undefined;
  onSelect: (alert: PetAlert) => void;
  onHover?: ((id: string | null) => void) | undefined;
}) {
  const map = useMap();
  const [groups, setGroups] = useState<AlertGroup[]>([]);
  const refresh = useCallback(() => setGroups(clusterAlerts(map, alerts)), [alerts, map]);
  useMapEvents({ moveend: refresh, zoomend: refresh });
  useEffect(() => { refresh(); }, [refresh]);
  const selectedAlert = alerts.find((alert) => alert.id === selectedId);

  const zoomToGroup = (group: AlertGroup) => {
    const bounds = L.latLngBounds(group.alerts.map((alert) => {
      const coordinates = getAlertPublicCoordinates(alert);
      return [coordinates.lat, coordinates.lng] as L.LatLngTuple;
    }));
    const targetZoom = Math.min(19, map.getZoom() + 3);
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
      map.flyTo([group.position.lat, group.position.lng], targetZoom, { duration: 0.5 });
      return;
    }
    map.flyToBounds(bounds, { padding: [48, 48], maxZoom: targetZoom, duration: 0.5 });
  };

  return (
    <>
      {selectedAlert?.locationPrivacy === "approximate" ? (
        <Circle
          center={[
            getAlertPublicCoordinates(selectedAlert).lat,
            getAlertPublicCoordinates(selectedAlert).lng,
          ]}
          radius={selectedAlert.approxRadiusMeters ?? 150}
          pathOptions={{ color: "#8B5CF6", weight: 1.5, fillColor: "#8B5CF6", fillOpacity: 0.12 }}
          interactive={false}
        />
      ) : null}
      {groups.map((group) => {
        const key = group.alerts.map((alert) => alert.id).sort().join(":");
        if (group.alerts.length > 1) {
          return (
            <Marker key={key} position={[group.position.lat, group.position.lng]} icon={clusterIcon(group.alerts.length)} eventHandlers={{ click: () => zoomToGroup(group) }}>
              <Popup>{group.alerts.length} señales cercanas</Popup>
            </Marker>
          );
        }
        const alert = group.alerts[0]!;
        const coordinates = getAlertPublicCoordinates(alert);
        return (
          <Marker
            key={alert.id}
            position={[coordinates.lat, coordinates.lng]}
            icon={alertIcon(alert, selectedId === alert.id || hoverId === alert.id)}
            eventHandlers={{ click: () => onSelect(alert), mouseover: () => onHover?.(alert.id), mouseout: () => onHover?.(null) }}
          >
            <Popup>
              <div className="w-56 space-y-2.5">
                <PetPhoto src={alert.photo} alt="" className="h-28 w-full rounded-xl object-cover" />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{alert.name}</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{alert.location}</div>
                  </div>
                  <span className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ color: STATUS_META[alert.status].color, backgroundColor: `color-mix(in srgb, ${STATUS_META[alert.status].color} 12%, transparent)` }}>
                    {STATUS_META[alert.status].label}
                  </span>
                </div>
                {alert.locationPrivacy === "approximate" ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200/70 bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700 dark:border-white/10 dark:bg-violet-950/40 dark:text-violet-300">
                    <Icon icon={faShieldHalved} /> Zona aprox. ~150 m
                  </div>
                ) : null}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

export default function PetMap({
  alerts,
  center,
  radiusKm,
  global,
  userLocation,
  locationAccuracy,
  locationCenterRequest,
  onRequestLocation,
  zoom,
  selectedId,
  onSelect,
  hoverId,
  onHover,
}: {
  alerts: PetAlert[];
  center: Coordinates;
  radiusKm: number;
  global: boolean;
  userLocation: Coordinates | null;
  locationAccuracy: number;
  locationCenterRequest: number;
  onRequestLocation: () => void;
  zoom: number;
  selectedId: string | null;
  onSelect: (alert: PetAlert) => void;
  hoverId?: string | null;
  onHover?: (id: string | null) => void;
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} zoomControl={false} className="h-full w-full">
      <MapView center={center} zoom={zoom} />
      <LocationRecenter userLocation={userLocation} request={locationCenterRequest} />
      <MapControls userLocation={userLocation} onRequestLocation={onRequestLocation} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {!global && (
        <>
          <Circle
            center={[center.lat, center.lng]}
            radius={radiusKm * 350}
            interactive={false}
            pathOptions={{ color: "#F43F5E", weight: 1.5, opacity: 0.45, fillOpacity: 0 }}
          />
          <Circle
            center={[center.lat, center.lng]}
            radius={radiusKm * 700}
            interactive={false}
            pathOptions={{ color: "#A855F7", weight: 1.5, opacity: 0.4, fillOpacity: 0 }}
          />
          <Circle
            center={[center.lat, center.lng]}
            radius={radiusKm * 1000}
            interactive={false}
            pathOptions={{ color: "#8B5CF6", weight: 2, opacity: 0.7, fillColor: "#8B5CF6", fillOpacity: 0.05, dashArray: "6 6" }}
          />
          <SearchRadarWave center={center} radiusKm={radiusKm} />
        </>
      )}
      <UserLocationLayer userLocation={userLocation} locationAccuracy={locationAccuracy} />
      <AlertMarkers alerts={alerts} selectedId={selectedId} hoverId={hoverId} onSelect={onSelect} onHover={onHover} />
    </MapContainer>
  );
}
