import pet1 from "@/assets/pet-1.jpg";
import pet2 from "@/assets/pet-2.jpg";
import pet3 from "@/assets/pet-3.jpg";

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
  distanceKm: number;
}

export const PIN_META: Record<PinType, { label: string; color: string }> = {
  lost: { label: "Perdido", color: "var(--coral)" },
  found: { label: "Encontrado", color: "var(--mint)" },
  sighting: { label: "Avistamiento", color: "var(--amber)" },
};

export const CENTER: [number, number] = [4.6533, -74.0836]; // Bogotá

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

export const PINS: Pin[] = [
  {
    id: "local-max",
    ownerId: "local-volunteer",
    type: "lost",
    lat: 4.6581,
    lng: -74.0719,
    title: "Max",
    subtitle: "Chapinero",
    description: "Golden retriever visto por última vez cerca del Parque 93.",
    species: "dog",
    urgency: "high",
    status: "active",
    photo: pet1,
    photoUrls: [pet1],
    photoPaths: [],
    date: "hace 2 h",
    eventDate: "2026-12-28",
    createdAt: "2026-12-28T18:00:00.000Z",
    authorName: "Valentina R.",
    linkedReportId: null,
    distanceKm: 1.2,
  },
  {
    id: "local-luna",
    ownerId: "local-shelter",
    type: "found",
    lat: 4.6462,
    lng: -74.0911,
    title: "Luna",
    subtitle: "Teusaquillo",
    description: "Gata atigrada y amigable encontrada cerca del parque.",
    species: "cat",
    urgency: "medium",
    status: "active",
    photo: pet2,
    photoUrls: [pet2],
    photoPaths: [],
    date: "hace 5 h",
    eventDate: "2026-12-28",
    createdAt: "2026-12-28T15:00:00.000Z",
    authorName: "Refugio Huellitas",
    linkedReportId: null,
    distanceKm: 2.4,
  },
  {
    id: "local-sighting-1",
    ownerId: "local-volunteer",
    type: "sighting",
    lat: 4.664,
    lng: -74.08,
    title: "Perro café pequeño",
    subtitle: "Zona G",
    description: "Visto caminando hacia el norte, cerca de la avenida principal.",
    species: "dog",
    urgency: "low",
    status: "pending",
    photo: pet3,
    photoUrls: [pet3],
    photoPaths: [],
    date: "hace 1 día",
    eventDate: "2026-12-27",
    createdAt: "2026-12-27T18:00:00.000Z",
    authorName: "Andrés M.",
    linkedReportId: null,
    distanceKm: 3.1,
  },
  {
    id: "local-found-1",
    ownerId: "local-shelter",
    type: "found",
    lat: 4.6389,
    lng: -74.0784,
    title: "Milo",
    subtitle: "La Soledad",
    description: "Perro joven que está a salvo con una persona voluntaria de la zona.",
    species: "dog",
    urgency: "medium",
    status: "active",
    photo: pet1,
    photoUrls: [pet1],
    photoPaths: [],
    date: "hace 1 día",
    eventDate: "2026-12-27",
    createdAt: "2026-12-27T14:00:00.000Z",
    authorName: "Persona voluntaria",
    linkedReportId: null,
    distanceKm: 4.7,
  },
  {
    id: "local-lost-1",
    ownerId: "local-volunteer",
    type: "lost",
    lat: 4.6742,
    lng: -74.0887,
    title: "Nala",
    subtitle: "Barrios Unidos",
    description: "Gata gris perdida desde ayer.",
    species: "cat",
    urgency: "high",
    status: "active",
    photo: pet2,
    photoUrls: [pet2],
    photoPaths: [],
    date: "hace 1 día",
    eventDate: "2026-12-27",
    createdAt: "2026-12-27T10:00:00.000Z",
    authorName: "Persona voluntaria",
    linkedReportId: null,
    distanceKm: 6.2,
  },
  {
    id: "local-reunited-1",
    ownerId: "local-shelter",
    type: "found",
    lat: 4.651,
    lng: -74.077,
    title: "Toby",
    subtitle: "Chapinero Alto",
    description: "Toby ya está en casa con su familia.",
    species: "dog",
    urgency: "low",
    status: "reunited",
    photo: pet3,
    photoUrls: [pet3],
    photoPaths: [],
    date: "hace 2 días",
    eventDate: "2026-12-26",
    createdAt: "2026-12-26T14:00:00.000Z",
    authorName: "Refugio Huellitas",
    linkedReportId: null,
    distanceKm: 2.8,
  },
];

export const ALERTS = PINS;
export const MOCK_STATS = [
  { label: "Mascotas reunidas", value: Math.max(1, PINS.filter((pin) => pin.status === "reunited").length), color: "text-mint" },
  { label: "Alertas activas", value: Math.max(1, PINS.filter((pin) => pin.status === "active").length), color: "text-coral" },
  { label: "Personas voluntarias", value: Math.max(1, new Set(PINS.filter((pin) => pin.ownerId === "local-volunteer").map((pin) => pin.authorName)).size), color: "text-violet" },
  { label: "Organizaciones", value: Math.max(1, new Set(PINS.filter((pin) => pin.ownerId === "local-shelter").map((pin) => pin.ownerId)).size), color: "text-foreground" },
];

/** Publicaciones de muestra para la vista de comunidad. */
export const POSTS = [
  { id: 1, author: "Valentina R.", group: "Personas rescatistas", time: "hace 12 min", text: "¡Max ya está en casa! 🧡 Después de 9 días, una vecina lo vio cerca del Parque 93. Gracias a todas las personas que compartieron la alerta.", photo: pet1, likes: 1284, comments: 96 },
  { id: 2, author: "Refugio Huellitas", group: "Refugios", time: "hace 1 h", text: "Recibimos 6 gatos de la zona de inundación de Suba. Buscamos hogares de paso para este fin de semana. ¡Se necesitan personas voluntarias!", photo: pet2, likes: 532, comments: 41 },
  { id: 3, author: "Andrés M.", group: "Personas voluntarias", time: "hace 3 h", text: "El equipo de recorrido nocturno cubrió 14 km en Teusaquillo. Confirmamos y registramos dos avistamientos.", photo: pet3, likes: 211, comments: 18 },
];
