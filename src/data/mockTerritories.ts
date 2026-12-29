import type { Coordinates } from "@/types/alerts";

export interface Territory {
  id: string;
  name: string;
  municipality: string;
  department: string;
  country: string;
  center: Coordinates;
}

export const DEFAULT_TERRITORY_ID = "la-ceja";

export const MOCK_TERRITORIES: Territory[] = [
  {
    id: "la-ceja",
    name: "La Ceja",
    municipality: "La Ceja",
    department: "Antioquia",
    country: "Colombia",
    center: { lat: 6.0268, lng: -75.4322 },
  },
  {
    id: "rionegro",
    name: "Rionegro",
    municipality: "Rionegro",
    department: "Antioquia",
    country: "Colombia",
    center: { lat: 6.1552, lng: -75.3737 },
  },
  {
    id: "el-retiro",
    name: "El Retiro",
    municipality: "El Retiro",
    department: "Antioquia",
    country: "Colombia",
    center: { lat: 6.0617, lng: -75.5031 },
  },
  {
    id: "medellin",
    name: "Medellín",
    municipality: "Medellín",
    department: "Antioquia",
    country: "Colombia",
    center: { lat: 6.2442, lng: -75.5812 },
  },
];
