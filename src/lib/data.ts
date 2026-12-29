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
  lost: { label: "Lost", color: "var(--coral)" },
  found: { label: "Found", color: "var(--mint)" },
  sighting: { label: "Sighting", color: "var(--amber)" },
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
    description: "Golden retriever last seen near Parque 93.",
    species: "dog",
    urgency: "high",
    status: "active",
    photo: pet1,
    photoUrls: [pet1],
    photoPaths: [],
    date: "2h ago",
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
    description: "Friendly tabby cat found near the park.",
    species: "cat",
    urgency: "medium",
    status: "active",
    photo: pet2,
    photoUrls: [pet2],
    photoPaths: [],
    date: "5h ago",
    eventDate: "2026-12-28",
    createdAt: "2026-12-28T15:00:00.000Z",
    authorName: "Huellitas Shelter",
    linkedReportId: null,
    distanceKm: 2.4,
  },
  {
    id: "local-sighting-1",
    ownerId: "local-volunteer",
    type: "sighting",
    lat: 4.664,
    lng: -74.08,
    title: "Small brown dog",
    subtitle: "Zona G",
    description: "Seen heading north near the main avenue.",
    species: "dog",
    urgency: "low",
    status: "pending",
    photo: pet3,
    photoUrls: [pet3],
    photoPaths: [],
    date: "1d ago",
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
    description: "Young dog currently safe with a local volunteer.",
    species: "dog",
    urgency: "medium",
    status: "active",
    photo: pet1,
    photoUrls: [pet1],
    photoPaths: [],
    date: "1d ago",
    eventDate: "2026-12-27",
    createdAt: "2026-12-27T14:00:00.000Z",
    authorName: "Local volunteer",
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
    description: "Gray cat missing from home since yesterday.",
    species: "cat",
    urgency: "high",
    status: "active",
    photo: pet2,
    photoUrls: [pet2],
    photoPaths: [],
    date: "1d ago",
    eventDate: "2026-12-27",
    createdAt: "2026-12-27T10:00:00.000Z",
    authorName: "Local volunteer",
    linkedReportId: null,
    distanceKm: 6.2,
  },
];

export const ALERTS = PINS;

/** Illustrative sample posts — the Community page labels them as examples. */
export const POSTS = [
  { id: 1, author: "Valentina R.", group: "Rescuers", time: "12m", text: "Max is HOME 🧡 After 9 days, a neighbor spotted him on the PawFinds radar near Parque 93. Thank you to everyone who shared!", photo: pet1, likes: 1284, comments: 96 },
  { id: 2, author: "Huellitas Shelter", group: "Shelters", time: "1h", text: "We just received 6 cats from the Suba flood zone. Looking for foster homes this weekend — volunteers welcome.", photo: pet2, likes: 532, comments: 41 },
  { id: 3, author: "Andrés M.", group: "Volunteers", time: "3h", text: "Night patrol team covered 14 km in Teusaquillo tonight. Two sightings confirmed and logged.", photo: pet3, likes: 211, comments: 18 },
];
