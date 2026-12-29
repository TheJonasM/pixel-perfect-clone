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
    id: "world",
    name: "Todo el mundo",
    municipality: "Todo el mundo",
    department: "",
    country: "",
    center: { lat: 20, lng: 0 },
  },
  {
    id: "la-ceja",
    name: "La Ceja",
    municipality: "La Ceja",
    department: "",
    country: "Colombia",
    center: { lat: 6.0268, lng: -75.4322 },
  },
  {
    id: "rionegro",
    name: "Rionegro",
    municipality: "Rionegro",
    department: "",
    country: "Colombia",
    center: { lat: 6.1552, lng: -75.3737 },
  },
  {
    id: "el-retiro",
    name: "El Retiro",
    municipality: "El Retiro",
    department: "",
    country: "Colombia",
    center: { lat: 6.0617, lng: -75.5031 },
  },
  {
    id: "medellin",
    name: "Medellín",
    municipality: "Medellín",
    department: "",
    country: "Colombia",
    center: { lat: 6.2442, lng: -75.5812 },
  },
  {
    id: "bogota",
    name: "Bogotá",
    municipality: "Bogotá",
    department: "",
    country: "Colombia",
    center: { lat: 4.711, lng: -74.0721 },
  },
  {
    id: "ciudad-de-mexico",
    name: "Ciudad de México",
    municipality: "Ciudad de México",
    department: "",
    country: "México",
    center: { lat: 19.4326, lng: -99.1332 },
  },
  {
    id: "buenos-aires",
    name: "Buenos Aires",
    municipality: "Buenos Aires",
    department: "",
    country: "Argentina",
    center: { lat: -34.6037, lng: -58.3816 },
  },
  {
    id: "madrid",
    name: "Madrid",
    municipality: "Madrid",
    department: "",
    country: "España",
    center: { lat: 40.4168, lng: -3.7038 },
  },
  {
    id: "miami",
    name: "Miami",
    municipality: "Miami",
    department: "",
    country: "EE. UU.",
    center: { lat: 25.7617, lng: -80.1918 },
  },
];
