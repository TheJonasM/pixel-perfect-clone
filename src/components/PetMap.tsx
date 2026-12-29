import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { PetPhoto } from "@/components/PetPhoto";
import type { Coordinates, PetAlert } from "@/types/alerts";

const STATUS_META = {
  lost: { label: "Perdida", color: "#ff6b6b", glyph: "!" },
  sighted: { label: "Avistada", color: "#f59e0b", glyph: "◉" },
  found: { label: "Encontrada", color: "#10b981", glyph: "✓" },
} as const;

function alertIcon(alert: PetAlert, selected: boolean) {
  const { color, glyph } = STATUS_META[alert.status];
  return L.divIcon({
    className: "",
    iconSize: [selected ? 44 : 36, selected ? 44 : 36],
    iconAnchor: [selected ? 22 : 18, selected ? 22 : 18],
    html: `<div class="pf-marker ${selected ? "pf-marker-selected" : ""}"><span class="dot" style="background:${color}">${glyph}</span></div>`,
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
