import pet1 from "@/assets/pet-1.jpg";
import pet2 from "@/assets/pet-2.jpg";
import pet3 from "@/assets/pet-3.jpg";
import { MOCK_ALERTS } from "@/data/mockAlerts";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import type { AlertStatus, Coordinates } from "@/types/alerts";

export type PinType = "lost" | "found" | "sighting";
export type Urgency = "low" | "medium" | "high" | "critical";
export type Status = "pending" | "active" | "reunited";
export type Species = "dog" | "cat" | "other";

export interface Pin {
  id: string;
  ownerId: string;
  type: PinType;
  lat: number;
  lng: number;
  title: string;
  subtitle: string;
  description: string;
  species: Species;
  urgency: Urgency;
  status: Status;
  photo?: string | undefined;
  photoUrls: string[];
  photoPaths: string[];
  date: string;
  eventDate: string;
  createdAt: string;
  authorName: string;
  linkedReportId: string | null;
  distanceKm: number | null;
}

export const PIN_META: Record<PinType, { label: string; color: string }> = {
  lost: { label: "Perdida", color: "var(--coral)" },
  found: { label: "Encontrada", color: "var(--mint)" },
  sighting: { label: "Avistada", color: "var(--amber)" },
};

export const CENTER: [number, number] = [
  MOCK_TERRITORIES[0]!.center.lat,
  MOCK_TERRITORIES[0]!.center.lng,
];

export const URGENCY_STYLE: Record<Urgency, string> = {
  low: "bg-mint/15 text-mint",
  medium: "bg-amber/20 text-amber",
  high: "bg-coral/15 text-coral",
  critical: "bg-destructive text-destructive-foreground",
};
export const STATUS_STYLE: Record<Status, string> = {
  pending: "bg-muted text-muted-foreground",
  active: "bg-violet/15 text-violet",
  reunited: "bg-mint/15 text-mint",
};

export function relativeDate(iso: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `Hace ${Math.max(1, minutes)} min`;
  if (minutes < 1440) return `Hace ${Math.floor(minutes / 60)} h`;
  if (minutes < 2880) return "Ayer";
  return `Hace ${Math.floor(minutes / 1440)} días`;
}

export function colombiaDate(iso: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}

function alertType(status: AlertStatus): PinType {
  return status === "sighted" ? "sighting" : status;
}

function distanceKm(lat: number, lng: number, center: Coordinates) {
  const { lat: baseLat, lng: baseLng } = center;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(lat - baseLat);
  const dLng = radians(lng - baseLng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(baseLat)) * Math.cos(radians(lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export const PINS: Pin[] = MOCK_ALERTS.map((alert) => ({
  id: alert.id,
  ownerId: alert.userId ?? "local-community",
  type: alertType(alert.status),
  lat: alert.coordinates.lat,
  lng: alert.coordinates.lng,
  title: alert.name,
  subtitle: alert.location,
  description: alert.description,
  species: alert.species,
  urgency: alert.urgency,
  status: alert.reviewStatus === "pending" ? "pending" : "active",
  photo: alert.photo,
  photoUrls: [alert.photo],
  photoPaths: [],
  date: relativeDate(alert.createdAt),
  eventDate: colombiaDate(alert.eventDate),
  createdAt: alert.createdAt,
  authorName: alert.authorName,
  linkedReportId: null,
  distanceKm: distanceKm(alert.coordinates.lat, alert.coordinates.lng, { lat: CENTER[0], lng: CENTER[1] }),
}));

export const ALERTS = PINS;

export function pinsForCenter(center: Coordinates | null): Pin[] {
  return PINS.map((pin) => ({
    ...pin,
    distanceKm: center ? distanceKm(pin.lat, pin.lng, center) : null,
  }));
}

export const MOCK_STATS = [
  { label: "Mascotas encontradas", value: MOCK_ALERTS.filter((alert) => alert.status === "found").length, color: "text-mint" },
  { label: "Alertas activas", value: MOCK_ALERTS.filter((alert) => alert.reviewStatus === "approved").length, color: "text-coral" },
  { label: "Personas voluntarias", value: new Set(MOCK_ALERTS.map((alert) => alert.authorName)).size, color: "text-violet" },
  { label: "Organizaciones", value: new Set(MOCK_ALERTS.filter((alert) => alert.userId?.startsWith("ceja-org")).map((alert) => alert.userId)).size, color: "text-foreground" },
];

/** Publicaciones de muestra para la vista de comunidad. */
export const POSTS = [
  { id: 1, author: "Mariana G.", group: "Personas rescatistas", time: "hace 12 min", text: "Estamos buscando a Luna por el Parque Principal de La Ceja. Si la ves, avísanos por favor.", photo: pet1, likes: 24, comments: 6 },
  { id: 2, author: "Refugio Patitas", group: "Refugios", time: "hace 1 h", text: "Milo está resguardado en San Cayetano. Ayúdanos a encontrar a su familia compartiendo su alerta.", photo: pet2, likes: 18, comments: 3 },
  { id: 3, author: "Andrés M.", group: "Personas voluntarias", time: "hace 3 h", text: "Recorrimos el Sector Centro y registramos un avistamiento. Gracias a quienes ayudan en la búsqueda.", photo: pet3, likes: 11, comments: 2 },
];
