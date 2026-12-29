import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { PetPhoto } from "@/components/PetPhoto";
import type { Coordinates, PetAlert } from "@/types/alerts";

const STATUS_META = {
  lost: { label: "Perdida", color: "#ff6b6b", icon: '<path d="M12 3.5c-1.6 0-2.8 1.8-2.8 4s1.2 4 2.8 4 2.8-1.8 2.8-4-1.2-4-2.8-4ZM5.2 8.5c-1.4 0-2.4 1.5-2.4 3.3s1 3.2 2.4 3.2 2.4-1.5 2.4-3.2-1-3.3-2.4-3.3Zm13.6 0c-1.4 0-2.4 1.5-2.4 3.3s1 3.2 2.4 3.2 2.4-1.5 2.4-3.2-1-3.3-2.4-3.3Zm-9.8 8c-2.1 0-4.3 2-4.3 4.1 0 1.4 1 2.4 2.3 2.4 1.8 0 2.6-1.4 5-1.4s3.2 1.4 5 1.4c1.3 0 2.3-1 2.3-2.4 0-2.1-2.2-4.1-4.3-4.1-1.2 0-1.9.6-3 .6s-1.8-.6-3-.6Z"/>' },
  sighted: { label: "Avistada", color: "#f59e0b", icon: '<path d="M12 5c-5.2 0-9.3 4.2-10.8 6.2a1.3 1.3 0 0 0 0 1.6C2.7 14.8 6.8 19 12 19s9.3-4.2 10.8-6.2a1.3 1.3 0 0 0 0-1.6C21.3 9.2 17.2 5 12 5Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2.2a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z"/>' },
  found: { label: "Encontrada", color: "#10b981", icon: '<path d="m9.2 16.2-4-4-1.6 1.6 5.6 5.6L22.4 6.2l-1.6-1.6L9.2 16.2Z"/>' },
} as const;

function alertIcon(alert: PetAlert, selected: boolean) {
  const { color, icon } = STATUS_META[alert.status];
  return L.divIcon({
    className: "",
    iconSize: [selected ? 44 : 36, selected ? 44 : 36],
    iconAnchor: [selected ? 22 : 18, selected ? 22 : 18],
    html: `<div class="pf-marker ${selected ? "pf-marker-selected" : ""}"><span class="dot" style="background:${color}"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">${icon}</svg></span></div>`,
  });
}

function locationIcon() {
  return L.divIcon({
    className: "",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    html: '<span class="pf-location-marker" aria-label="Tu ubicación"></span>',
  });
}

function MapView({ center, zoom }: { center: Coordinates; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.6 });
  }, [center.lat, center.lng, map, zoom]);
  return null;
}

export default function PetMap({
  alerts,
  center,
  radiusKm,
  global,
  userLocation,
  zoom,
  selectedId,
  onSelect,
}: {
  alerts: PetAlert[];
  center: Coordinates;
  radiusKm: number;
  global: boolean;
  userLocation: Coordinates | null;
  zoom: number;
  selectedId: string | null;
  onSelect: (alert: PetAlert) => void;
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} zoomControl={false} className="h-full w-full">
      <MapView center={center} zoom={zoom} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {!global && <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000}
        pathOptions={{ color: "#8B5CF6", weight: 1.5, fillColor: "#8B5CF6", fillOpacity: 0.06, dashArray: "6 6" }} />}
      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={locationIcon()} zIndexOffset={1000}>
          <Popup>Tu ubicación</Popup>
        </Marker>
      )}
      {alerts.map((alert) => (
        <Marker
          key={alert.id}
          position={[alert.coordinates.lat, alert.coordinates.lng]}
          icon={alertIcon(alert, selectedId === alert.id)}
          eventHandlers={{ click: () => onSelect(alert) }}
        >
          <Popup>
            <div className="flex w-52 gap-3">
              <PetPhoto src={alert.photo} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: STATUS_META[alert.status].color }}>{STATUS_META[alert.status].label}</div>
                <div className="truncate text-sm font-bold">{alert.name}</div>
                <div className="text-xs opacity-70">{alert.location}</div>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
