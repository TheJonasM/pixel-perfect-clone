import type { PetAlert } from "@/types/alerts";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const eventDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const photos = [
  "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1551717743-49959800b1f6?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1592194996308-7b43878e84a6?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1558788353-f76d92427f16?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=900&q=85",
];

type MockAlert = Omit<PetAlert, "photo" | "createdAt" | "eventDate" | "updates"> & {
  photoIndex: number;
  minutes: number;
  days: number;
};

const entries: MockAlert[] = [
  { id: "ceja-luna", name: "Luna", status: "lost", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0276, lng: -75.4311 }, location: "Parque Principal", description: "Luna es una criolla mediana de pelaje claro. Se perdió durante el paseo de la tarde; llevaba collar rosado.", urgency: "high", authorName: "Mariana G.", userId: "ceja-user-1", photoIndex: 0, minutes: 15, days: 0 },
  { id: "ceja-max", name: "Max", status: "sighted", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0252, lng: -75.4364 }, location: "Sector Centro", description: "Perro café con pecho blanco visto caminando junto a la carrera 20. Se veía tranquilo y sin compañía.", urgency: "medium", authorName: "Andrés M.", userId: "ceja-user-2", photoIndex: 2, minutes: 42, days: 0 },
  { id: "ceja-milo", name: "Milo", status: "found", species: "cat", reviewStatus: "approved", coordinates: { lat: 6.0323, lng: -75.4288 }, location: "Barrio San Cayetano", description: "Gato naranja encontrado en el antejardín. Está resguardado y tiene agua mientras aparece su familia.", urgency: "low", authorName: "Refugio Patitas", userId: "ceja-org-1", photoIndex: 1, minutes: 105, days: 0 },
  { id: "ceja-nala", name: "Nala", status: "lost", species: "cat", reviewStatus: "approved", coordinates: { lat: 6.0188, lng: -75.4392 }, location: "Sector La Aldea", description: "Gata gris de ojos verdes. Puede estar asustada; responde a su nombre y suele acercarse si le hablan suave.", urgency: "high", authorName: "Paola R.", userId: "ceja-user-3", photoIndex: 3, minutes: 180, days: 0 },
  { id: "ceja-toby", name: "Toby", status: "sighted", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0354, lng: -75.4408 }, location: "Sector Payuco", description: "Avistamiento de perro pequeño blanco y negro cerca de la cancha. No se dejó agarrar, pero siguió por la vía principal.", urgency: "medium", authorName: "Camilo P.", userId: "ceja-user-4", photoIndex: 4, minutes: 310, days: 0 },
  { id: "ceja-simon", name: "Simón", status: "found", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0204, lng: -75.4257 }, location: "Barrio Fátima", description: "Perro joven de orejas oscuras encontrado cerca de la tienda del barrio. Está a salvo con una familia vecina.", urgency: "low", authorName: "Laura V.", userId: "ceja-user-5", photoIndex: 6, minutes: 420, days: 0 },
  { id: "ceja-canela", name: "Canela", status: "lost", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0127, lng: -75.4329 }, location: "Sector La Milagrosa", description: "Canela es una perrita color miel, lleva placa azul y necesita medicamento diario. Se perdió al abrirse el portón.", urgency: "critical", authorName: "Julián C.", userId: "ceja-user-6", photoIndex: 8, minutes: 720, days: 0 },
  { id: "ceja-coco", name: "Coco", status: "sighted", species: "other", reviewStatus: "approved", coordinates: { lat: 6.0401, lng: -75.4212 }, location: "Sector La Argentina", description: "Conejo blanco visto junto a una zona verde. Se encuentra quieto bajo un arbusto; se solicita apoyo para resguardarlo.", urgency: "medium", authorName: "Natalia S.", userId: "ceja-user-7", photoIndex: 14, minutes: 1380, days: 0 },
  { id: "ceja-pelusa", name: "Pelusa", status: "lost", species: "cat", reviewStatus: "approved", coordinates: { lat: 6.0089, lng: -75.4441 }, location: "Sector San José", description: "Gata blanca y negra de pelo largo, escapó anoche. Tiene una mancha negra sobre la nariz.", urgency: "high", authorName: "Diana T.", userId: "ceja-user-8", photoIndex: 5, minutes: 1740, days: 1 },
  { id: "ceja-rocky", name: "Rocky", status: "found", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0473, lng: -75.4356 }, location: "Sector El Tambo", description: "Perro grande color crema encontrado cerca de la vía al Tambo. Es sociable y lleva collar sin placa.", urgency: "low", authorName: "Equipo Patitas", userId: "ceja-org-2", photoIndex: 11, minutes: 2600, days: 1 },
  { id: "ceja-bruno", name: "Bruno", status: "lost", species: "dog", reviewStatus: "approved", coordinates: { lat: 6.0038, lng: -75.4291 }, location: "Sector El Hipódromo", description: "Perro negro de tamaño mediano con una mancha blanca en el cuello. Se asusta con el ruido de motos.", urgency: "medium", authorName: "Sofía L.", userId: "ceja-user-10", photoIndex: 12, minutes: 4380, days: 3 },
  { id: "ceja-lola", name: "Lola", status: "sighted", species: "dog", reviewStatus: "pending", coordinates: { lat: 6.0291, lng: -75.4478 }, location: "Sector La Paz", description: "Perrita pequeña color canela vista cerca de la iglesia. Se recibe información para confirmar si tiene familia.", urgency: "low", authorName: "Daniela F.", userId: "ceja-user-11", photoIndex: 13, minutes: 5820, days: 4 },
];

export const MOCK_ALERTS: PetAlert[] = entries.map(({ photoIndex, minutes, days, ...alert }) => ({
  ...alert,
  photo: photos[photoIndex]!,
  createdAt: minutesAgo(minutes),
  eventDate: eventDate(days),
  updates: [],
}));
