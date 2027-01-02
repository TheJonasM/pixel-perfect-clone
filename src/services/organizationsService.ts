import type { Organization, OrganizationBooking, PartnerApplication } from "@/types/organizations";

export const ORG_FAVORITES_KEY = "pawfinds:v1:org-favorites";
export const ORG_BOOKINGS_KEY = "pawfinds:v1:org-bookings";
export const PARTNER_APPS_KEY = "pawfinds:v1:partner-apps";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

export const ORGANIZATIONS: Organization[] = [
  {
    id: "org-huellas",
    name: "Clínica Veterinaria Huellas La Ceja",
    category: "veterinary",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: true,
    is24h: true,
    isOpenNow: true,
    rating: 4.9,
    reviewsCount: 148,
    distanceKm: 0.8,
    address: "Calle 19 # 20-45",
    neighborhood: "Parque Principal",
    phone: "+57 604 555 0184",
    whatsapp: "+57 300 555 0184",
    hoursText: "Abierto las 24 horas, todos los días",
    services: ["Consulta general", "Vacunación", "Urgencias", "Laboratorio", "Lectura de microchip"],
    badge: "Aliado Verificado",
    coordinates: { lat: 6.0303, lng: -75.4309 },
    coverImage: photo("1644675272883-0c4d582528d8"),
    description:
      "La clínica de Luna. Atención integral para perros y gatos, con recepción de mascotas encontradas mediante QR PawFinds y lectura de microchip.",
    responseTime: "Responde en menos de 10 min",
  },
  {
    id: "org-oriente-24",
    name: "Hospital Veterinario Oriente 24/7",
    category: "emergency_24h",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: true,
    is24h: true,
    isOpenNow: true,
    rating: 4.8,
    reviewsCount: 212,
    distanceKm: 1.6,
    address: "Carrera 22 # 7-80, frente a Viva La Ceja",
    neighborhood: "Viva La Ceja",
    phone: "+57 604 555 0247",
    whatsapp: "+57 300 555 0247",
    hoursText: "Urgencias 24 horas, 7 días",
    services: ["Urgencias", "Cirugía", "Hospitalización", "Imágenes diagnósticas", "Lectura de microchip"],
    badge: "Punto Seguro QR",
    coordinates: { lat: 6.0176, lng: -75.4352 },
    coverImage: photo("1628009368231-7bb7cfcb0def"),
    description:
      "Hospital con quirófano y hospitalización permanente para emergencias del Oriente antioqueño.",
    responseTime: "Atención inmediata en urgencias",
  },
  {
    id: "org-patitas",
    name: "Fundación Refugio Patitas de Esperanza",
    category: "shelter",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: true,
    is24h: false,
    isOpenNow: false,
    rating: 4.9,
    reviewsCount: 96,
    distanceKm: 3.4,
    address: "Vereda El Tambo, km 2",
    neighborhood: "El Tambo",
    phone: "+57 604 555 0312",
    whatsapp: "+57 300 555 0312",
    hoursText: "Martes a domingo, 9:00 a.m. – 4:00 p.m.",
    services: ["Adopción", "Hogar de paso", "Recepción de rescates", "Voluntariado"],
    badge: "Punto Seguro QR",
    coordinates: { lat: 6.0072, lng: -75.4038 },
    coverImage: photo("1623387641168-d9803ddd3f35"),
    description:
      "Refugio que recibe, identifica y reubica perros y gatos extraviados o abandonados.",
    responseTime: "Responde el mismo día",
  },
  {
    id: "org-velvet",
    name: "Spa Canino & Peluquería Velvet Paws",
    category: "grooming",
    verified: true,
    isSafePoint: false,
    hasMicrochipReader: false,
    is24h: false,
    isOpenNow: true,
    rating: 4.8,
    reviewsCount: 134,
    distanceKm: 0.5,
    address: "Carrera 20 # 17-32",
    neighborhood: "Parque Principal",
    phone: "+57 604 555 0426",
    whatsapp: "+57 300 555 0426",
    hoursText: "Lunes a sábado, 8:00 a.m. – 7:00 p.m.",
    services: ["Baño y secado", "Corte de raza", "Corte de uñas", "Limpieza dental"],
    badge: "Aliado Verificado",
    coordinates: { lat: 6.0261, lng: -75.4268 },
    coverImage: photo("1516734212186-a967f81ad0d7"),
    description: "Peluquería sin estrés, con citas individuales y productos hipoalergénicos.",
    responseTime: "Responde en menos de 30 min",
  },
  {
    id: "org-bosque",
    name: "Hotel & Guardería Campestre Bosque Feliz",
    category: "daycare",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: false,
    is24h: false,
    isOpenNow: true,
    rating: 4.9,
    reviewsCount: 87,
    distanceKm: 4.2,
    address: "Vereda Pontezuela, parcelación El Roble",
    neighborhood: "Pontezuela",
    phone: "+57 604 555 0538",
    whatsapp: "+57 300 555 0538",
    hoursText: "Todos los días, 7:00 a.m. – 6:00 p.m.",
    services: ["Guardería de día", "Hospedaje nocturno", "Zonas verdes", "Transporte"],
    badge: "PawFinds Select",
    coordinates: { lat: 6.0512, lng: -75.4471 },
    coverImage: photo("1548199973-03cce0bbc87b"),
    description: "Espacio campestre cercado con cuidadores permanentes y reporte diario a la familia.",
    responseTime: "Responde en menos de 1 hora",
  },
  {
    id: "org-petmarket",
    name: "Tienda & Nutrición PetMarket La Ceja",
    category: "pet_shop",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: false,
    is24h: false,
    isOpenNow: true,
    rating: 4.7,
    reviewsCount: 203,
    distanceKm: 1.1,
    address: "Centro comercial San Nicolás, local 14",
    neighborhood: "San Nicolás",
    phone: "+57 604 555 0641",
    whatsapp: "+57 300 555 0641",
    hoursText: "Lunes a domingo, 9:00 a.m. – 8:00 p.m.",
    services: ["Venta de placas QR PawFinds", "Activación de placas QR", "Alimento y accesorios", "Asesoría nutricional"],
    badge: "Punto Seguro QR",
    coordinates: { lat: 6.0342, lng: -75.4224 },
    coverImage: photo("1589924691995-400dc9ecc119"),
    description: "Tienda especializada donde puedes comprar y activar tu placa QR PawFinds.",
    responseTime: "Responde en menos de 20 min",
  },
  {
    id: "org-adiestramiento",
    name: "Centro de Adiestramiento & Paseos Oriente",
    category: "daycare",
    verified: true,
    isSafePoint: false,
    hasMicrochipReader: false,
    is24h: false,
    isOpenNow: true,
    rating: 4.8,
    reviewsCount: 61,
    distanceKm: 2.3,
    address: "Vía La Ceja – El Tambo, km 1",
    neighborhood: "El Tambo",
    phone: "+57 604 555 0759",
    whatsapp: "+57 300 555 0759",
    hoursText: "Lunes a sábado, 6:00 a.m. – 6:00 p.m.",
    services: ["Obediencia básica", "Socialización", "Paseos guiados", "Modificación de conducta"],
    badge: "Aliado Verificado",
    coordinates: { lat: 6.0158, lng: -75.4156 },
    coverImage: photo("1587300003388-59208cc962cb"),
    description: "Entrenamiento en refuerzo positivo y paseos en grupos pequeños.",
    responseTime: "Responde en menos de 2 horas",
  },
  {
    id: "org-san-lucas",
    name: "Clínica Felina & Vacunación San Lucas",
    category: "veterinary",
    verified: true,
    isSafePoint: true,
    hasMicrochipReader: true,
    is24h: false,
    isOpenNow: true,
    rating: 4.9,
    reviewsCount: 74,
    distanceKm: 1.4,
    address: "Carrera 18 # 23-15",
    neighborhood: "San Nicolás",
    phone: "+57 604 555 0863",
    whatsapp: "+57 300 555 0863",
    hoursText: "Lunes a sábado, 8:00 a.m. – 6:00 p.m.",
    services: ["Consulta felina", "Vacunación", "Desparasitación", "Esterilización"],
    badge: "Aliado Verificado",
    coordinates: { lat: 6.0361, lng: -75.4318 },
    coverImage: photo("1450778869180-41d0601e046e"),
    description:
      "Consultorio de bajo estrés especializado en gatos, con salas de espera separadas y plan de vacunación.",
    responseTime: "Responde en menos de 15 min",
  },
];

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(parsed)) throw new Error("El formato guardado no es una lista.");
    return parsed as T[];
  } catch (error) {
    throw new Error("No se pudieron leer los datos guardados.", { cause: error });
  }
}

function writeList<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch (error) {
    throw new Error("No se pudieron guardar los cambios.", { cause: error });
  }
}

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function listFavoriteIds(): string[] {
  return readList<string>(ORG_FAVORITES_KEY);
}

export function toggleFavorite(organizationId: string): string[] {
  const current = listFavoriteIds();
  const next = current.includes(organizationId)
    ? current.filter((id) => id !== organizationId)
    : [...current, organizationId];
  writeList(ORG_FAVORITES_KEY, next);
  return next;
}

export function createBooking(input: Omit<OrganizationBooking, "id" | "createdAt">): OrganizationBooking {
  const booking = { ...input, id: makeId("booking"), createdAt: new Date().toISOString() };
  writeList(ORG_BOOKINGS_KEY, [booking, ...readList<OrganizationBooking>(ORG_BOOKINGS_KEY)]);
  return booking;
}

export function listPartnerApplications(): PartnerApplication[] {
  return readList<PartnerApplication>(PARTNER_APPS_KEY);
}

export function createPartnerApplication(
  input: Omit<PartnerApplication, "id" | "radicado" | "createdAt">,
): PartnerApplication {
  const existing = readList<PartnerApplication>(PARTNER_APPS_KEY);
  let radicado: string;
  do {
    radicado = `PF-B2B-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (existing.some((item) => item.radicado === radicado));
  const application = { ...input, id: makeId("partner"), radicado, createdAt: new Date().toISOString() };
  writeList(PARTNER_APPS_KEY, [application, ...existing]);
  return application;
}
