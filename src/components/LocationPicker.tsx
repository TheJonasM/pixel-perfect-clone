import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { faPaw } from "@fortawesome/free-solid-svg-icons";
import "leaflet/dist/leaflet.css";
import { CENTER } from "@/lib/data";

const pawPathData = Array.isArray(faPaw.icon[4]) ? faPaw.icon[4].join(" ") : faPaw.icon[4];
const icon = L.divIcon({
  className: "",
  iconSize: [40, 46],
  iconAnchor: [20, 44],
  html: `<span title="Arrastra para ajustar el punto" class="cursor-grab active:cursor-grabbing transition-transform hover:-translate-y-0.5" style="display:block;width:40px;height:46px;filter:drop-shadow(0 6px 12px rgba(15,23,42,0.28))">
    <svg width="40" height="46" viewBox="0 0 40 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="pawfinds-report-pin-gradient" x1="0" y1="0" x2="40" y2="46" gradientUnits="userSpaceOnUse"><stop stop-color="#F43F5E"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs>
      <path d="M20 2C10.45 2 2.7 9.75 2.7 19.3c0 11.5 15.2 23.7 17.3 25.2 2.1-1.5 17.3-13.7 17.3-25.2C37.3 9.75 29.55 2 20 2Z" fill="url(#pawfinds-report-pin-gradient)" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
      <svg x="10" y="10" width="20" height="20" viewBox="0 0 512 512"><path d="${pawPathData}" fill="white"/></svg>
    </svg>
  </span>`,
});

function Clicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ value, request }: { value: { lat: number; lng: number } | null; request: number }) {
  const map = useMap();
  useEffect(() => {
    if (value && request > 0) map.flyTo([value.lat, value.lng], 16, { duration: 0.6 });
  }, [map, request, value]);
  return null;
}

export default function LocationPicker({
  value,
  onPick,
  readOnly,
  approximateRadiusMeters,
  recenterRequest = 0,
}: {
  value: { lat: number; lng: number } | null;
  onPick?: (lat: number, lng: number) => void;
  readOnly?: boolean;
  approximateRadiusMeters?: number;
  recenterRequest?: number;
}) {
  const eventHandlers = onPick ? {
    dragend: (event: L.DragEndEvent) => {
      const { lat, lng } = event.target.getLatLng();
      onPick(lat, lng);
    },
  } : undefined;

  return (
    <MapContainer center={value ? [value.lat, value.lng] : CENTER} zoom={value ? 14 : 12} className="h-full w-full" scrollWheelZoom={!readOnly}>
      <Recenter value={value} request={recenterRequest} />
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {!readOnly && onPick && <Clicker onPick={onPick} />}
      {value && (
        <>
          {approximateRadiusMeters ? (
            <Circle
              center={[value.lat, value.lng]}
              radius={approximateRadiusMeters}
              pathOptions={{ color: "#8B5CF6", weight: 1.5, fillColor: "#8B5CF6", fillOpacity: 0.12 }}
              interactive={false}
            />
          ) : null}
          <Marker position={[value.lat, value.lng]} icon={icon} draggable={!readOnly && Boolean(onPick)} {...(eventHandlers ? { eventHandlers } : {})} />
        </>
      )}
    </MapContainer>
  );
}
