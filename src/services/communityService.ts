import { MOCK_ALERTS } from "@/data/mockAlerts";
import { ORGANIZATIONS } from "@/services/organizationsService";
import { listPets } from "@/services/petsService";
import type {
  CreatorAnalytics,
  ProfileHighlight,
  ProfileMedal,
  ProfileTestimonial,
  CaptionCue,
  CommunityComment,
  CommunityGif,
  CommunityMember,
  CommunityPost,
  CommunityRelation,
  CommunityShort,
  CommunityStory,
  CommunityTrack,
  CommunityVideo,
  PublicCommunityPet,
  PublicCommunityProfile,
  PublicProfileEdits,
  BusinessInfo,
  HighlightCollection,
  ProfileLink,
  ProfileLinkKind,
  ReactionType,
  SponsoredAd,
} from "@/types/community";

const MEMBERS_KEY = "pawfinds:v1:community-members";
const STORIES_KEY = "pawfinds:v1:community-stories";
const POSTS_KEY = "pawfinds:v1:community-posts";
export const COMMUNITY_CHANGE_EVENT = "pawfinds:community-change";
export const ME_ID = "me";
/** sessionStorage key the messages module reads to open a conversation. */
export const MESSAGE_TARGET_KEY = "friendId";
const MUTED_KEY = "pawfinds:v1:community:muted-authors";
const NO_REACTIONS: Record<ReactionType, number> = { love: 0, paw: 0, joy: 0, care: 0 };

/** "Apoyo" (support) was renamed to "¡Cuentas conmigo!" (care). */
const migrateType = (type: string) => (type === "support" ? "care" : type) as ReactionType;
const migrateCounts = (counts: Partial<Record<string, number>> = {}) => {
  const result: Partial<Record<ReactionType, number>> = {};
  for (const [type, count] of Object.entries(counts)) result[migrateType(type)] = (result[migrateType(type)] ?? 0) + (count ?? 0);
  return result;
};

const photo = (id: string, width = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
const face = (id: string) => `${photo(id, 160)}&h=160&crop=faces`;

export const GIF_CATALOG: CommunityGif[] = [
  { id: "gif-happy", title: "Cola feliz", image: photo("1558788353-f76d92427f16", 480), motion: "wiggle" },
  { id: "gif-run", title: "A correr", image: photo("1530281700549-e82e7bf110d6", 480), motion: "pan" },
  { id: "gif-cool", title: "Modo relajado", image: photo("1533738363-b7f9aef128ce", 480), motion: "sway" },
  { id: "gif-surprise", title: "Sorpresa", image: photo("1514888286974-6c03e2ca1dba", 480), motion: "zoom" },
  { id: "gif-party", title: "Celebración", image: photo("1548199973-03cce0bbc87b", 480), motion: "bounce" },
  { id: "gif-love", title: "Mucho amor", image: photo("1517849845537-4d257902454a", 480), motion: "pulse" },
];

export const TRACK_CATALOG: CommunityTrack[] = [
  { title: "Paseo de domingo", artist: "Los Caminantes", duration: "0:30" },
  { title: "Patitas al sol", artist: "Mora Verde", duration: "0:30" },
  { title: "Vuelta a casa", artist: "Sierra Clara", duration: "0:30" },
  { title: "Neblina en La Ceja", artist: "Río Manso", duration: "0:30" },
  { title: "Siesta larga", artist: "Lofi Canino", duration: "0:30" },
  { title: "Cola feliz", artist: "Banda del Parque", duration: "0:30" },
];

export const DEMO_CLIPS = [
  { id: "clip-1", label: "Rastro saluda", mediaUrl: "/RASTRO1.mp4", thumbnailUrl: "/RASTRO1.jpeg", durationSec: 10 },
  { id: "clip-2", label: "Rastro explora", mediaUrl: "/RASTRO2.mp4", thumbnailUrl: "/RASTRO2.jpeg", durationSec: 10 },
  { id: "clip-3", label: "Rastro celebra", mediaUrl: "/RASTRO3.mp4", thumbnailUrl: "/RASTRO3.jpeg", durationSec: 10 },
  { id: "clip-light", label: "Intro de día", mediaUrl: "/RASTRO_INTRO_LIGHT.mp4", thumbnailUrl: "", durationSec: 10 },
  { id: "clip-dark", label: "Intro de noche", mediaUrl: "/RASTRO_INTRO_DARK.mp4", thumbnailUrl: "", durationSec: 10 },
];

const SEED_DATE = "2026-12-30T15:00:00.000Z";

const cues = (...lines: string[]): CaptionCue[] =>
  lines.map((text, index) => ({ start: (index * 10) / lines.length, end: ((index + 1) * 10) / lines.length, text }));

function demoVideo(id: string, authorId: string, clip: number, captions: CaptionCue[]): CommunityVideo {
  const { mediaUrl, thumbnailUrl, durationSec } = DEMO_CLIPS[clip]!;
  return { id, authorId, createdAt: SEED_DATE, updatedAt: SEED_DATE, mediaUrl, thumbnailUrl, durationSec, captions };
}

export const WEEKLY_REUNIONS = [
  {
    id: "reunion-simon", pet: "Simón", neighborhood: "Fátima", time: "Hace 2 días", image: photo("1583337130417-3346a1be7dee", 640),
    detail: "Volvió a Fátima gracias al aviso de una tienda del barrio.",
    story: "Simón se asustó con la pólvora y salió por la puerta del garaje. La tendera de la esquina vio la alerta, le ofreció agua y avisó a su familia. Estuvo fuera menos de tres horas.",
  },
  {
    id: "reunion-michi", pet: "Michi", neighborhood: "San Cayetano", time: "Hace 4 días", image: photo("1574158622682-e40e69881006", 640),
    detail: "Lo reconocieron por el QR en San Cayetano y llamaron a su familia.",
    story: "Michi apareció en un patio a dos cuadras de casa. Quien lo encontró escaneó la placa QR de su collar y llamó de inmediato. Volvió esa misma tarde.",
  },
];

export const NEXT_EVENT = {
  weekday: "SÁB",
  day: "18",
  title: "Jornada de Vacunación y Microchips",
  place: "Parque Principal",
  neighbors: 42,
  attendees: [
    { name: "Camila Restrepo", avatar: face("1494790108377-be9c29b29330") },
    { name: "Andrés Mejía", avatar: face("1507003211169-0a1dd7228f2d") },
    { name: "Laura Vélez", avatar: face("1438761681033-6461ffad8d80") },
  ],
  image: photo("1576201836106-db1758fd1c97", 1200),
  kicker: "Lo que se está preparando en el barrio",
  teaser: "Dicen que este sábado nadie se va a querer ir del parque. Habrá microchips, carnés al día y una sorpresa para los primeros peludos que lleguen.",
  detail: "Un equipo veterinario revisará el esquema de vacunación y explicará cómo un microchip puede acortar el camino de regreso a casa. Los cupos y horarios se confirman en Eventos y Noticias.",
  allies: ["Clínica Veterinaria Huellas La Ceja", "PetMarket La Ceja", "Bosque Feliz"],
};

const EVENT_INTEREST_KEY = "pawfinds:v1:community-event-interest";

export const isInterestedInEvent = () =>
  typeof window !== "undefined" && window.localStorage.getItem(EVENT_INTEREST_KEY) === "1";

export function setEventInterest(interested: boolean) {
  try {
    window.localStorage.setItem(EVENT_INTEREST_KEY, interested ? "1" : "0");
  } catch (error) {
    throw new Error("No se pudo guardar tu interés en el evento.", { cause: error });
  }
}

function member(
  id: string,
  name: string,
  handle: string,
  avatarId: string,
  neighborhood: string,
  pet: { name: string; breed: string; imageId: string; temperament: string },
  extra: Pick<CommunityMember, "badge" | "relation" | "mutualFriends" | "park"> & { isTrustCircle?: boolean; verified?: boolean },
): CommunityMember {
  return {
    id,
    name,
    handle,
    avatar: face(avatarId),
    neighborhood,
    petName: pet.name,
    petBreed: pet.breed,
    petAvatar: photo(pet.imageId, 160),
    petTemperament: pet.temperament,
    isTrustCircle: false,
    verified: true,
    ...extra,
  };
}

const seedMembers: CommunityMember[] = [
  member("camila", "Camila Restrepo", "camila.r", "1494790108377-be9c29b29330", "San Cayetano",
    { name: "Kira", breed: "Border Collie", imageId: "1551717743-49959800b1f6", temperament: "Enérgica y juguetona" },
    { badge: "Rescatista", relation: "friend", mutualFriends: 4, park: "Parque Principal", isTrustCircle: true }),
  member("andres", "Andrés Mejía", "andresm", "1507003211169-0a1dd7228f2d", "Fátima",
    { name: "Bongo", breed: "Beagle", imageId: "1543466835-00a7907e9de1", temperament: "Curioso y sociable" },
    { badge: "Paseador del barrio", relation: "friend", mutualFriends: 3, park: "Parque Principal" }),
  member("laura", "Laura Vélez", "lauvelez", "1438761681033-6461ffad8d80", "La Aldea",
    { name: "Misu", breed: "Gata mestiza", imageId: "1573865526739-10659fec78a5", temperament: "Tranquila y observadora" },
    { badge: "Hogar de paso", relation: "friend", mutualFriends: 2, park: "Parque La Aldea" }),
  member("julian", "Julián Cardona", "juliancardona", "1500648767791-00dcc994a43e", "La Milagrosa",
    { name: "Canela", breed: "Criolla", imageId: "1587300003388-59208cc962cb", temperament: "Dulce y tímida" },
    { badge: "Vecino verificado", relation: "pending_incoming", mutualFriends: 2, park: "Parque La Milagrosa" }),
  member("daniela", "Daniela Franco", "danifranco", "1534528741775-53994a69daeb", "La Paz",
    { name: "Olivia", breed: "French Poodle", imageId: "1516734212186-a967f81ad0d7", temperament: "Cariñosa y calmada" },
    { badge: "Vecina verificada", relation: "pending_incoming", mutualFriends: 1, park: "Parque Principal" }),
  member("paola", "Paola Ríos", "paorios", "1544005313-94ddf0286df2", "Payuco",
    { name: "Thor", breed: "Labrador", imageId: "1558788353-f76d92427f16", temperament: "Noble y muy activo" },
    { badge: "Voluntaria", relation: "suggested", mutualFriends: 3, park: "Cancha de Payuco" }),
  member("felipe", "Felipe Gómez", "felipeg", "1506794778202-cad84cf45f1d", "San José",
    { name: "Pancho", breed: "Pug", imageId: "1517849845537-4d257902454a", temperament: "Relajado y amigable" },
    { badge: "Vecino nuevo", verified: false, relation: "suggested", mutualFriends: 1, park: "Parque Principal" }),
  member("sara", "Sara Montoya", "saramontoya", "1472099645785-5658abf4ff4e", "El Tambo",
    { name: "Maple", breed: "Golden Retriever", imageId: "1552053831-71594a27632d", temperament: "Sociable, ama el agua" },
    { badge: "Caminante de domingo", relation: "suggested", mutualFriends: 2, park: "Sendero El Tambo" }),
  member("emma", "Emma Walker", "emmawalker", "1580489944761-15a19d654956", "La Aldea",
    { name: "Biscuit", breed: "Criollo", imageId: "1583337130417-3346a1be7dee", temperament: "Alegre y glotón" },
    { badge: "Vecina nueva", relation: "suggested", mutualFriends: 1, park: "Parque Principal" }),
];

function author(id: string) {
  const found = seedMembers.find((item) => item.id === id)!;
  return {
    authorId: found.id,
    authorName: found.name,
    authorAvatar: found.avatar,
  };
}

function postAuthor(id: string) {
  const found = seedMembers.find((item) => item.id === id)!;
  return { ...author(id), authorHandle: found.handle, authorBadge: found.badge };
}

function petTag(id: string) {
  const found = seedMembers.find((item) => item.id === id)!;
  return { name: found.petName, breed: found.petBreed, avatar: found.petAvatar };
}

const urgentAlert = MOCK_ALERTS.find((alert) => alert.id === "ceja-canela")!;

const seedStories: CommunityStory[] = [
  { id: "story-canela", ...author("julian"), audience: "community", kind: "urgent_search", image: urgentAlert.photo, caption: "Seguimos buscando a Canela. Color miel, placa azul y necesita su medicamento.", location: "Sector La Milagrosa", createdAtLabel: "Hace 25 min", viewed: false, alertId: urgentAlert.id },
  { id: "story-thor", ...author("paola"), audience: "community", kind: "reunion", image: photo("1558788353-f76d92427f16"), caption: "Thor ya está en casa. Gracias, vecinos de Payuco.", location: "Sector Payuco", createdAtLabel: "Hace 2 h", viewed: false },
  { id: "story-kira", ...author("camila"), audience: "friends", kind: "moment", image: photo("1530281700549-e82e7bf110d6"), caption: "Kira descubrió que le encanta correr entre el pasto mojado.", location: "Parque Principal", createdAtLabel: "Hace 1 h", musicTrack: { title: "Paseo de domingo", artist: "Los Caminantes" }, viewed: false },
  { id: "story-bongo", ...author("andres"), audience: "friends", kind: "moment", image: photo("1543466835-00a7907e9de1"), caption: "Cara de quien pide la segunda vuelta a la manzana.", location: "Barrio Fátima", createdAtLabel: "Hace 3 h", musicTrack: { title: "Cola feliz", artist: "Banda del Parque" }, viewed: false },
  { id: "story-misu", ...author("laura"), audience: "friends", kind: "moment", image: photo("1573865526739-10659fec78a5"), caption: "Turno de vigilancia en la ventana.", location: "Sector La Aldea", createdAtLabel: "Hace 5 h", musicTrack: { title: "Siesta larga", artist: "Lofi Canino" }, viewed: false },
  { id: "story-maple", ...author("sara"), audience: "community", kind: "moment", image: photo("1552053831-71594a27632d"), caption: "Maple encontró el charco más grande del sendero.", location: "Sendero El Tambo", createdAtLabel: "Hace 4 h", musicTrack: { title: "Neblina en La Ceja", artist: "Río Manso" }, filter: "warm", viewed: false },
  { id: "story-pancho", ...author("felipe"), audience: "community", kind: "moment", image: photo("1517849845537-4d257902454a"), caption: "Pancho ya saluda a todo el parque. Somos nuevos, ¡preséntense!", location: "Parque Principal · La Ceja", createdAtLabel: "Hace 6 h", filter: "vivid", viewed: false },
  { id: "story-biscuit", ...author("emma"), audience: "community", kind: "moment", image: photo("1558788353-f76d92427f16"), caption: "Biscuit aprobó su primer paseo por La Aldea.", location: "Sector La Aldea", createdAtLabel: "Hace 8 h", viewed: false },
  { id: "story-olivia", ...author("daniela"), audience: "community", kind: "moment", image: photo("1516734212186-a967f81ad0d7"), caption: "Olivia estrena corte de pelo.", location: "Barrio La Paz", createdAtLabel: "Hace 9 h", viewed: false },
  { id: "story-bongo-night", ...author("andres"), audience: "friends", kind: "moment", image: photo("1530281700549-e82e7bf110d6"), caption: "Última vuelta antes de dormir.", location: "Barrio Fátima", createdAtLabel: "Hace 10 h", viewed: false },
  { id: "story-misu-nap", ...author("laura"), audience: "friends", kind: "moment", image: photo("1533738363-b7f9aef128ce"), caption: "Misu no recibe visitas antes del mediodía.", location: "Sector La Aldea", createdAtLabel: "Hace 11 h", viewed: false },
  { id: "story-kira-bath", ...author("camila"), audience: "friends", kind: "moment", image: photo("1583337130417-3346a1be7dee"), secondImage: photo("1551717743-49959800b1f6"), layout: "collage", filter: "sunset", caption: "Antes y después del baño del sábado.", location: "San Cayetano", createdAtLabel: "Hace 7 h", viewed: false },
];

const seedPosts: CommunityPost[] = [
  {
    id: "post-reunion",
    ...postAuthor("paola"),
    audience: "community",
    category: "reunion",
    petTag: petTag("paola"),
    text: "¡De vuelta en casa tras 6 horas! Thor salió cuando quedó el portón abierto. Una vecina vio la alerta, lo reconoció y le dio agua hasta que llegamos.",
    mediaType: "image",
    mediaUrl: photo("1558788353-f76d92427f16", 1200),
    reunionBadge: "Reencuentro verificado",
    reactions: { love: 48, paw: 19, joy: 22, care: 9 },
    saved: false,
    location: "La Ceja",
    pinnedCommentId: "comment-1",
    comments: [
      { id: "comment-vet", authorName: "Dra. Natalia Ossa", authorAvatar: face("1559839734-2b71ea197ec2"), authorBadge: "Vet Verificado", text: "Qué buena noticia. Después de una escapada revisen almohadillas e hidratación, y si cojea llévenlo a control.", createdAtLabel: "Hace 35 min", reactions: { care: 7, paw: 3 } },
      { id: "comment-reply-1", parentId: "comment-1", authorName: "Paola Ríos", authorAvatar: face("1544005313-94ddf0286df2"), text: "@Camila Restrepo gracias por compartir la alerta tan rápido.", createdAtLabel: "Hace 28 min", reactions: { love: 4 } },
      { id: "comment-1", authorName: "Camila Restrepo", authorAvatar: face("1494790108377-be9c29b29330"), text: "Qué alivio tan grande. Abrazo para Thor.", createdAtLabel: "Hace 40 min" },
      { id: "comment-2", authorName: "Andrés Mejía", authorAvatar: face("1507003211169-0a1dd7228f2d"), gifUrl: "gif-party", createdAtLabel: "Hace 32 min" },
      { id: "comment-3", authorName: "Emma Walker", authorAvatar: face("1580489944761-15a19d654956"), text: "So happy Thor is back home! What a great neighborhood.", translation: "¡Qué alegría que Thor esté de vuelta en casa! Qué gran vecindario.", createdAtLabel: "Hace 20 min" },
    ],
    createdAtLabel: "Hace 1 h",
  },
  {
    id: "post-shelter",
    authorId: "refugio-huellas",
    authorName: "Refugio Huellas Felices",
    authorHandle: "huellasfelices",
    authorAvatar: photo("1548199973-03cce0bbc87b", 160),
    authorBadge: "Refugio Aliado",
    audience: "community",
    category: "reunion",
    text: "Lola llegó flaquita y con miedo. Seis semanas después ya tiene familia. Gracias a quienes donaron comida. #AdoptaNoCompres #LaCeja",
    mediaType: "image",
    mediaUrl: photo("1583337130417-3346a1be7dee", 1200),
    mediaUrls: [photo("1583337130417-3346a1be7dee", 1200), photo("1552053831-71594a27632d", 1200), photo("1587300003388-59208cc962cb", 1200)],
    beforeAfter: true,
    location: "La Ceja",
    reactions: { love: 64, paw: 31, joy: 18, care: 27 },
    saved: false,
    comments: [],
    createdAtLabel: "Hace 2 h",
  },
  {
    id: "post-moment",
    ...postAuthor("camila"),
    audience: "friends",
    category: "moment",
    petTag: petTag("camila"),
    text: "Mañana de parque con la mejor compañía. Volvimos con barro hasta las orejas y cero arrepentimientos. #DomingoDeParque #LaCeja",
    location: "La Ceja",
    mediaType: "image",
    mediaUrl: photo("1548199973-03cce0bbc87b", 1200),
    musicTrack: TRACK_CATALOG[1]!,
    reactions: { love: 22, paw: 11, joy: 14, care: 0 },
    saved: false,
    comments: [],
    createdAtLabel: "Hace 3 h",
  },
  {
    id: "post-english",
    ...postAuthor("emma"),
    audience: "community",
    category: "general",
    petTag: petTag("emma"),
    text: "Hi neighbors! We just moved to La Aldea with our dog Biscuit. He is very friendly and loves to play. Any tips for a good morning walk?",
    translation: "¡Hola, vecinos! Acabamos de mudarnos a La Aldea con nuestro perro Biscuit. Es muy amigable y le encanta jugar. ¿Algún consejo para un buen paseo por la mañana?",
    mediaType: "none",
    reactions: { love: 12, paw: 9, joy: 4, care: 2 },
    saved: false,
    comments: [],
    createdAtLabel: "Hace 4 h",
  },
  {
    id: "post-playdate",
    ...postAuthor("andres"),
    audience: "community",
    category: "playdate",
    petTag: petTag("andres"),
    text: "Armemos manada: paseo tranquilo para que los peludos socialicen. Traigan correa, agua y bolsitas. #PaseoEnManada",
    location: "La Ceja",
    mediaType: "none",
    playdate: {
      place: "Parque Principal de La Ceja",
      dateLabel: "Sábado · 9:00 a. m.",
      attendeesCount: 6,
      joined: false,
      attendees: [
        { name: "Laura Vélez", avatar: face("1438761681033-6461ffad8d80") },
        { name: "Sara Montoya", avatar: face("1472099645785-5658abf4ff4e") },
        { name: "Felipe Gómez", avatar: face("1506794778202-cad84cf45f1d") },
      ],
    },
    reactions: { love: 17, paw: 13, joy: 8, care: 2 },
    saved: false,
    comments: [],
    createdAtLabel: "Hace 6 h",
  },
  {
    id: "post-video",
    authorId: "pawfinds",
    authorName: "PawFinds",
    authorHandle: "pawfinds",
    authorAvatar: "/favicon.svg",
    authorBadge: "Cuenta oficial",
    audience: "community",
    category: "tip",
    text: "Consejo de Rastro: revisa hoy que el collar de tu peludo tenga su placa QR y que tu teléfono de contacto esté actualizado.",
    mediaType: "video",
    mediaUrl: "/RASTRO1.mp4",
    video: demoVideo("video-qr", "pawfinds", 0, cues("Hola, soy Rastro, de PawFinds.", "Revisa que el collar de tu peludo tenga su placa QR.", "Y actualiza tu teléfono de contacto.")),
    reactions: { love: 35, paw: 27, joy: 6, care: 12 },
    saved: false,
    comments: [],
    createdAtLabel: "Ayer",
  },
  {
    id: "post-video-walk",
    ...postAuthor("camila"),
    audience: "community",
    category: "tip",
    petTag: petTag("camila"),
    text: "Antes de salir a caminar: agua, bolsitas y la correa bien ajustada. Rastro lo resume en diez segundos. #PaseoSeguro #LaCeja",
    location: "La Ceja",
    mediaType: "video",
    mediaUrl: "/RASTRO2.mp4",
    video: demoVideo("video-walk", "camila", 1, cues("Antes de salir, lleva agua fresca.", "No olvides las bolsitas.", "Y revisa que la correa esté bien ajustada.")),
    reactions: { love: 19, paw: 24, joy: 7, care: 5 },
    saved: false,
    comments: [],
    createdAtLabel: "Ayer",
  },
  {
    id: "post-poll",
    ...postAuthor("sara"),
    audience: "community",
    category: "playdate",
    text: "Estamos organizando la caminata canina del domingo. ¡Voten para elegir el punto de encuentro!",
    mediaType: "none",
    poll: {
      question: "¿Dónde hacemos la caminata canina del domingo en La Ceja?",
      options: [
        { id: "park", label: "Parque Principal", votes: 14 },
        { id: "tambo", label: "Sendero El Tambo", votes: 21 },
        { id: "payuco", label: "Ruta por Payuco", votes: 8 },
      ],
    },
    reactions: { love: 11, paw: 7, joy: 5, care: 3 },
    saved: false,
    comments: [],
    createdAtLabel: "Ayer",
  },
];

function read<T>(key: string, seed: T[]): T[] {
  if (typeof window === "undefined") return seed;
  const raw = window.localStorage.getItem(key);
  if (raw === null) return seed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error("Los datos guardados de la comunidad no son válidos.", { cause: error });
  }
  if (!Array.isArray(parsed)) throw new Error("Los datos guardados de la comunidad no son válidos.");
  return parsed as T[];
}

function write<T>(key: string, items: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch (error) {
    throw new Error("No se pudo guardar. Libera espacio o usa un archivo más liviano.", { cause: error });
  }
  window.dispatchEvent(new Event(COMMUNITY_CHANGE_EVENT));
}

const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// Data saved by an earlier version keeps the user's changes and gains newer fields and seeds.
export function listMembers() {
  const stored = read(MEMBERS_KEY, seedMembers).map((item) => ({ ...seedMembers.find((seed) => seed.id === item.id), ...item }));
  return [...stored, ...seedMembers.filter((seed) => !stored.some((item) => item.id === seed.id))];
}

export function listStories(): CommunityStory[] {
  const stored = read(STORIES_KEY, seedStories).map((story) =>
    story.reaction ? { ...story, reaction: migrateType(story.reaction) } : story,
  );
  return [...stored, ...seedStories.filter((seed) => !stored.some((story) => story.id === seed.id))];
}

const migrateComment = (comment: CommunityComment): CommunityComment => ({
  ...comment,
  ...(comment.reactions ? { reactions: migrateCounts(comment.reactions) } : {}),
  ...(comment.userReaction ? { userReaction: migrateType(comment.userReaction) } : {}),
});

/** Seed content that is refreshed over saved copies, keeping what the user changed. */
function seedContent(seed: CommunityPost) {
  const { text, mediaType, mediaUrl, mediaUrls, beforeAfter, location, video } = seed;
  return Object.fromEntries(
    Object.entries({ text, mediaType, mediaUrl, mediaUrls, beforeAfter, location, video }).filter(([, value]) => value !== undefined),
  ) as Partial<CommunityPost>;
}

export function listPosts(): CommunityPost[] {
  const posts = read(POSTS_KEY, seedPosts).map((post): CommunityPost => {
    const seed = seedPosts.find((item) => item.id === post.id);
    const seedComments = seed?.comments ?? [];
    return {
      ...post,
      ...(seed ? seedContent(seed) : {}),
      // An empty string means the user unpinned the seeded comment.
      ...(post.pinnedCommentId === undefined && seed?.pinnedCommentId ? { pinnedCommentId: seed.pinnedCommentId } : {}),
      reactions: { ...NO_REACTIONS, ...seed?.reactions, ...migrateCounts(post.reactions) },
      ...(post.userReaction ? { userReaction: migrateType(post.userReaction) } : {}),
      comments: [
        ...seedComments.map((item) => post.comments.find((comment) => comment.id === item.id) ?? item),
        ...post.comments.filter((comment) => !seedComments.some((item) => item.id === comment.id)),
      ].map(migrateComment),
    };
  });
  // Newer seed posts keep their place next to the seed that precedes them.
  seedPosts.forEach((seed, index) => {
    if (posts.some((post) => post.id === seed.id)) return;
    const previous = seedPosts[index - 1]?.id;
    posts.splice(posts.findIndex((post) => post.id === previous) + 1, 0, seed);
  });
  return posts;
}

function patch<T extends { id: string }>(key: string, items: T[], id: string, change: (item: T) => T) {
  if (!items.some((item) => item.id === id)) throw new Error("Este contenido ya no está disponible.");
  write(key, items.map((item) => (item.id === id ? change(item) : item)));
}

const patchMember = (id: string, change: (item: CommunityMember) => CommunityMember) =>
  patch(MEMBERS_KEY, listMembers(), id, change);
const patchStory = (id: string, change: (item: CommunityStory) => CommunityStory) =>
  patch(STORIES_KEY, listStories(), id, change);
const patchPost = (id: string, change: (item: CommunityPost) => CommunityPost) =>
  patch(POSTS_KEY, listPosts(), id, (post) => ({ ...change(post), updatedAt: new Date().toISOString() }));

export function setRelation(memberId: string, relation: CommunityRelation) {
  patchMember(memberId, (item) => ({
    ...item,
    relation,
    isTrustCircle: relation === "friend" && item.isTrustCircle,
  }));
}

export function toggleTrustCircle(memberId: string) {
  patchMember(memberId, (item) => ({ ...item, isTrustCircle: !item.isTrustCircle }));
}

export function sendWalkInvite(memberId: string) {
  patchMember(memberId, (item) => ({ ...item, walkInviteSent: true }));
}

export function markStoryViewed(storyId: string) {
  if (listStories().find((story) => story.id === storyId)?.viewed !== false) return;
  patchStory(storyId, (story) => ({ ...story, viewed: true }));
}

export function replyToStory(storyId: string, reply: string) {
  patchStory(storyId, (story) => ({ ...story, replies: [...(story.replies ?? []), reply] }));
}

export function reactToStory(storyId: string, reaction: ReactionType) {
  patchStory(storyId, (story) => {
    const { reaction: previous, ...rest } = story;
    return previous === reaction ? rest : { ...rest, reaction };
  });
}

export function createStory(input: Omit<CommunityStory, "id" | "viewed" | "createdAt" | "createdAtLabel">) {
  write(STORIES_KEY, [
    { ...input, id: newId("story"), viewed: false, createdAt: new Date().toISOString(), createdAtLabel: "Ahora" },
    ...listStories(),
  ]);
}

/** What the composer knows about an attached video; the service completes the record. */
export type VideoUpload = Pick<CommunityVideo, "mediaUrl" | "thumbnailUrl" | "durationSec"> & { captions?: CaptionCue[] };

export function createPost(
  input: Omit<CommunityPost, "id" | "reactions" | "saved" | "comments" | "createdAt" | "createdAtLabel" | "video">,
  upload?: VideoUpload,
) {
  assertCanPublish(input.authorId);
  const now = new Date().toISOString();
  write(POSTS_KEY, [
    {
      ...input,
      ...(upload ? { video: { captions: [], ...upload, id: newId("video"), authorId: input.authorId, createdAt: now, updatedAt: now } } : {}),
      id: newId("post"),
      reactions: { ...NO_REACTIONS },
      saved: false,
      comments: [],
      updatedAt: now,
      createdAt: now,
      createdAtLabel: "Ahora",
    },
    ...listPosts(),
  ]);
}

export function reactToPost(postId: string, reaction: ReactionType) {
  patchPost(postId, (post) => {
    const { userReaction: previous, ...rest } = post;
    const reactions = { ...post.reactions };
    if (previous) reactions[previous] -= 1;
    if (previous === reaction) return { ...rest, reactions };
    reactions[reaction] += 1;
    return { ...rest, reactions, userReaction: reaction };
  });
}

export function toggleSaved(postId: string) {
  patchPost(postId, (post) => ({ ...post, saved: !post.saved }));
}

export type CommentInput = Pick<CommunityComment, "authorName" | "authorAvatar" | "authorBadge" | "parentId" | "text" | "gifUrl" | "imageUrl">;

const newComment = (input: CommentInput): CommunityComment =>
  ({ ...input, id: newId("comment"), createdAt: new Date().toISOString(), createdAtLabel: "Ahora" });

const withCommentReaction = (comments: CommunityComment[], commentId: string, reaction: ReactionType) =>
  comments.map((comment) => {
    if (comment.id !== commentId) return comment;
    const { userReaction: previous, ...rest } = comment;
    const reactions = { ...comment.reactions };
    if (previous) reactions[previous] = Math.max(0, (reactions[previous] ?? 0) - 1);
    if (previous === reaction) return { ...rest, reactions };
    reactions[reaction] = (reactions[reaction] ?? 0) + 1;
    return { ...rest, reactions, userReaction: reaction };
  });

export function addComment(postId: string, input: CommentInput) {
  patchPost(postId, (post) => ({ ...post, comments: [...post.comments, newComment(input)] }));
}

export function reactToComment(postId: string, commentId: string, reaction: ReactionType) {
  patchPost(postId, (post) => ({ ...post, comments: withCommentReaction(post.comments, commentId, reaction) }));
}

export function togglePinComment(postId: string, commentId: string) {
  patchPost(postId, (post) => ({ ...post, pinnedCommentId: post.pinnedCommentId === commentId ? "" : commentId }));
}

/* ---------- Moderation ---------- */

const REPORT_THRESHOLD_KEY = "pawfinds:v1:community:report-threshold";
const SUSPENSIONS_KEY = "pawfinds:v1:community:suspensions";
const DEFAULT_REPORT_THRESHOLD = 3;

export interface AuthorSuspension {
  authorId: string;
  /** ISO date, or "permanent". */
  until: string;
}

/** Reports needed to hide content preventively; 0 turns the rule off. */
export const getReportThreshold = () => read<number>(REPORT_THRESHOLD_KEY, [DEFAULT_REPORT_THRESHOLD])[0] ?? DEFAULT_REPORT_THRESHOLD;

const reachesThreshold = (count: number) => getReportThreshold() > 0 && count >= getReportThreshold();

function withReport<T extends { reportCount?: number; moderationHidden?: boolean }>(item: T, reason: string) {
  const reportCount = (item.reportCount ?? 0) + 1;
  return { ...item, reportReason: reason, reportCount, ...(reachesThreshold(reportCount) ? { moderationHidden: true } : {}) };
}

export function setReportThreshold(threshold: number) {
  write(REPORT_THRESHOLD_KEY, [threshold]);
  listPosts().filter((post) => !post.moderationHidden && reachesThreshold(post.reportCount ?? 0))
    .forEach((post) => setModerationHidden("post", post.id, true));
  listShorts().filter((short) => !short.moderationHidden && reachesThreshold(short.reportCount ?? 0))
    .forEach((short) => setModerationHidden("short", short.id, true));
}

export function setModerationHidden(kind: "post" | "short", id: string, moderationHidden: boolean) {
  if (kind === "post") patchPost(id, (post) => ({ ...post, moderationHidden }));
  else patchShort(id, (short) => ({ ...short, moderationHidden }));
}

export function dismissReports(kind: "post" | "short", id: string) {
  if (kind === "post") patchPost(id, ({ reportReason: _reason, ...post }) => ({ ...post, reported: false, reportCount: 0, moderationHidden: false }));
  else patchShort(id, ({ reportReason: _reason, ...short }) => ({ ...short, reportCount: 0, moderationHidden: false }));
}

export const listSuspensions = () =>
  read<AuthorSuspension>(SUSPENSIONS_KEY, []).filter((item) => item.until === "permanent" || item.until > new Date().toISOString());

export function setAuthorSuspension(authorId: string, until: string | null) {
  const others = listSuspensions().filter((item) => item.authorId !== authorId);
  write(SUSPENSIONS_KEY, until ? [...others, { authorId, until }] : others);
}

function assertCanPublish(authorId: string) {
  if (listSuspensions().some((item) => item.authorId === authorId)) {
    throw new Error("Tu cuenta está suspendida temporalmente y no puede publicar.");
  }
}

function visibleToPublic<T extends { authorId: string; moderationHidden?: boolean }>(items: T[]) {
  const suspended = new Set(listSuspensions().map((item) => item.authorId));
  return items.filter((item) => !item.moderationHidden && !suspended.has(item.authorId));
}

export const listPublicPosts = () => visibleToPublic(listPosts());
export const listPublicShorts = () => visibleToPublic(listShorts());

export function reportPost(postId: string, reason: string) {
  patchPost(postId, (post) => ({ ...withReport(post, reason), reported: true }));
}

export function setPostHidden(postId: string, hidden: boolean) {
  patchPost(postId, (post) => ({ ...post, hidden }));
}

export function addShare(postId: string) {
  patchPost(postId, (post) => ({ ...post, shares: (post.shares ?? 0) + 1 }));
}

export interface MutedAuthor {
  id: string;
  name: string;
}

export const listMutedAuthors = () => read<MutedAuthor>(MUTED_KEY, []);

export function muteAuthor(author: MutedAuthor) {
  write(MUTED_KEY, [...listMutedAuthors().filter((item) => item.id !== author.id), author]);
}

/** Without an id, everyone is unmuted. */
export function unmuteAuthor(id?: string) {
  write(MUTED_KEY, id ? listMutedAuthors().filter((item) => item.id !== id) : []);
}

export function votePoll(postId: string, optionId: string) {
  patchPost(postId, (post) => {
    if (!post.poll || post.poll.userVotedOptionId) return post;
    return {
      ...post,
      poll: {
        ...post.poll,
        userVotedOptionId: optionId,
        options: post.poll.options.map((option) =>
          option.id === optionId ? { ...option, votes: option.votes + 1 } : option,
        ),
      },
    };
  });
}

export function toggleJoinPlaydate(postId: string) {
  patchPost(postId, (post) => {
    if (!post.playdate) return post;
    const joined = !post.playdate.joined;
    return {
      ...post,
      playdate: { ...post.playdate, joined, attendeesCount: post.playdate.attendeesCount + (joined ? 1 : -1) },
    };
  });
}

/* ---------- Shorts ---------- */

const SHORTS_KEY = "pawfinds:v1:community-shorts";

function seedShort(
  id: string,
  authorId: string,
  clip: number,
  data: Pick<CommunityShort, "title" | "caption" | "hashtags" | "views" | "reactions" | "comments" | "petTag"> & { lines: string[]; cover: string },
): CommunityShort {
  const { lines, cover, ...rest } = data;
  return { ...demoVideo(id, authorId, clip, cues(...lines)), thumbnailUrl: photo(cover, 600), audience: "community", shares: 0, saved: false, ...rest };
}

const seedComment = (id: string, memberId: string, text: string, parentId?: string): CommunityComment => {
  const { authorName, authorAvatar } = author(memberId);
  return { id, authorName, authorAvatar, text, createdAtLabel: "Hace 1 h", ...(parentId ? { parentId } : {}) };
};

const seedShorts: CommunityShort[] = [
  seedShort("short-qr", "pawfinds", 0, {
    cover: "1587300003388-59208cc962cb", title: "La placa QR en 10 segundos", caption: "Un escaneo y quien encuentre a tu peludo puede avisarte.",
    hashtags: ["#PlacaQR", "#PawFinds", "#Rastro"], views: 2480, reactions: { love: 120, paw: 84, joy: 12, care: 31 },
    lines: ["Esta placa puede acortar el regreso a casa.", "Quien la escanee verá cómo avisarte.", "Revisa hoy que tu contacto esté al día."],
    comments: [
      seedComment("short-qr-c1", "laura", "Ya activé la de Misu, fue muy fácil."),
      seedComment("short-qr-c2", "andres", "Bongo también la tiene desde hoy.", "short-qr-c1"),
    ],
  }),
  seedShort("short-reunion", "paola", 2, {
    cover: "1558788353-f76d92427f16", title: "Thor volvió a casa", caption: "Seis horas de susto y una vecina con el corazón enorme.",
    hashtags: ["#Reencuentro", "#LaCeja", "#Rescate"], views: 5310, petTag: petTag("paola"), reactions: { love: 342, paw: 98, joy: 140, care: 55 },
    lines: ["El portón quedó abierto y Thor salió.", "Una vecina vio la alerta.", "¡Y esta noche duerme en casa!"],
    comments: [seedComment("short-reunion-c1", "camila", "Lloré con este reencuentro.")],
  }),
  seedShort("short-heat", "camila", 1, {
    cover: "1551717743-49959800b1f6", title: "Paseos sin calor", caption: "Si el piso quema tu mano, también quema sus patitas.",
    hashtags: ["#TipPeludo", "#PaseoSeguro"], views: 1870, petTag: petTag("camila"), reactions: { love: 76, paw: 66, joy: 9, care: 40 },
    lines: ["Toca el piso antes de salir.", "Si quema tu mano, quema sus patas.", "Prefiere la mañana o la tarde."],
    comments: [],
  }),
  seedShort("short-adopt", "sara", 3, {
    cover: "1552053831-71594a27632d", title: "Adoptar cambia dos vidas", caption: "Hay peludos esperando en los refugios del Oriente antioqueño.",
    hashtags: ["#AdoptaNoCompres", "#Refugio"], views: 940, reactions: { love: 58, paw: 22, joy: 15, care: 48 },
    lines: ["Cada adopción libera un cupo de rescate.", "Pregunta por hogares de paso.", "Tu casa puede ser la próxima."],
    comments: [],
  }),
  seedShort("short-night", "andres", 4, {
    cover: "1543466835-00a7907e9de1", title: "Paseo de noche", caption: "Reflectivos y correa corta para que todos los vean.",
    hashtags: ["#PaseoNocturno", "#Seguridad"], views: 655, petTag: petTag("andres"), reactions: { love: 29, paw: 41, joy: 11, care: 8 },
    lines: ["De noche, que se vean de lejos.", "Usa collar reflectivo.", "Y mantén la correa corta en las vías."],
    comments: [],
  }),
];

/** Saved records keep the user's changes; seeds not yet saved are appended. */
export function listShorts(): CommunityShort[] {
  // Seeded covers are refreshed over saved copies.
  const stored = read(SHORTS_KEY, seedShorts).map((item) => {
    const seed = seedShorts.find((candidate) => candidate.id === item.id);
    return seed?.thumbnailUrl ? { ...item, thumbnailUrl: seed.thumbnailUrl } : item;
  });
  return [...stored, ...seedShorts.filter((seed) => !stored.some((item) => item.id === seed.id))];
}

const patchShort = (id: string, change: (item: CommunityShort) => CommunityShort) =>
  patch(SHORTS_KEY, listShorts(), id, (item) => ({ ...change(item), updatedAt: new Date().toISOString() }));

export function createShort(
  input: Pick<CommunityShort, "authorId" | "title" | "caption" | "hashtags" | "petTag" | "aiGenerated"> & VideoUpload,
): string {
  assertCanPublish(input.authorId);
  const now = new Date().toISOString();
  const id = newId("short");
  write<CommunityShort>(SHORTS_KEY, [
    { captions: [], ...input, id, audience: "community", createdAt: now, updatedAt: now, views: 0, shares: 0, reactions: { ...NO_REACTIONS }, saved: false, comments: [] },
    ...listShorts(),
  ]);
  return id;
}

export function reactToShort(shortId: string, reaction: ReactionType) {
  patchShort(shortId, (short) => {
    const { userReaction: previous, ...rest } = short;
    const reactions = { ...short.reactions };
    if (previous) reactions[previous] -= 1;
    if (previous === reaction) return { ...rest, reactions };
    reactions[reaction] += 1;
    return { ...rest, reactions, userReaction: reaction };
  });
}

export const toggleSavedShort = (shortId: string) => patchShort(shortId, (short) => ({ ...short, saved: !short.saved }));
export const setShortHidden = (shortId: string, hidden: boolean) => patchShort(shortId, (short) => ({ ...short, hidden }));
export const reportShort = (shortId: string, reason: string) => patchShort(shortId, (short) => withReport(short, reason));
export const addShortView = (shortId: string) => patchShort(shortId, (short) => ({ ...short, views: short.views + 1 }));
export const addShortShare = (shortId: string) => patchShort(shortId, (short) => ({ ...short, shares: short.shares + 1 }));

export const addShortComment = (shortId: string, input: CommentInput) =>
  patchShort(shortId, (short) => ({ ...short, comments: [...short.comments, newComment(input)] }));
export const reactToShortComment = (shortId: string, commentId: string, reaction: ReactionType) =>
  patchShort(shortId, (short) => ({ ...short, comments: withCommentReaction(short.comments, commentId, reaction) }));
export const togglePinShortComment = (shortId: string, commentId: string) =>
  patchShort(shortId, (short) => ({ ...short, pinnedCommentId: short.pinnedCommentId === commentId ? "" : commentId }));

/* ---------- Public social profiles ---------- */

const PUBLIC_EDITS_KEY = "pawfinds:v1:community:public-profile";

const allyAccount = (id: string, handle: string) =>
  ORGANIZATIONS.filter((item) => item.id === id && item.verified).map((item) => ({
    userId: item.id, displayName: item.name, handle, avatarUrl: item.coverImage, badge: "Aliado Verificado",
    city: `${item.neighborhood}, La Ceja`, bio: item.description, rescues: id === "org-huellas" ? 42 : 6, coverUrl: item.coverImage,
  }));

/** Accounts that publish without being neighbors. */
const PUBLIC_ACCOUNTS = [
  ...allyAccount("org-huellas", "clinicahuellas"),
  ...allyAccount("org-velvet", "velvetpaws"),
  { userId: "pawfinds", displayName: "PawFinds", handle: "pawfinds", avatarUrl: "/favicon.svg", badge: "Cuenta oficial", city: "La Ceja", bio: "Consejos, alertas y reencuentros de la red PawFinds.", rescues: 0, coverUrl: photo("1548199973-03cce0bbc87b", 1200) },
  { userId: "refugio-huellas", displayName: "Refugio Huellas Felices", handle: "huellasfelices", avatarUrl: photo("1548199973-03cce0bbc87b", 160), badge: "Refugio Aliado", city: "La Ceja", bio: "Rescatamos, cuidamos y buscamos familia.", rescues: 128, coverUrl: photo("1450778869180-41d0601e046e", 1200) },
  { userId: "dra-natalia-ossa", displayName: "Dra. Natalia Ossa", handle: "natalia.ossa", avatarUrl: face("1559839734-2b71ea197ec2"), badge: "Vet Verificado", city: "La Ceja", bio: "Medicina veterinaria para los peludos del barrio.", rescues: 17, coverUrl: photo("1576201836106-db1758fd1c97", 1200) },
];

// Verified allies take part in the feed, so their profiles are reachable from posts and comments.
for (const [organizationId, text, reply] of [
  ["org-huellas", "Recuerden: la lectura de microchip es gratis para peludos encontrados. Estamos abiertos las 24 horas.", "Si lo necesitan, en la clínica leemos el microchip sin costo."],
  ["org-velvet", "Manto limpio, paseo feliz. Esta semana revisamos uñas sin costo con cada baño.", "¡Qué alegría! Le regalamos un baño de bienvenida."],
] as const) {
  const account = PUBLIC_ACCOUNTS.find((item) => item.userId === organizationId);
  if (!account) continue;
  const signature = { authorName: account.displayName, authorAvatar: account.avatarUrl, authorBadge: account.badge };
  seedPosts[0]?.comments.push({ ...signature, id: `comment-${organizationId}`, text: reply, createdAtLabel: "Hace 30 min" });
  seedPosts.push({
    ...signature, id: `post-${organizationId}`, authorId: organizationId, authorHandle: account.handle,
    audience: "community", category: "tip", text, mediaType: "image", mediaUrl: account.coverUrl, location: "La Ceja",
    reactions: { love: 24, paw: 18, joy: 3, care: 11 }, saved: false, comments: [], createdAtLabel: "Hace 2 d",
  });
}

const MEMBER_RESCUES: Record<string, number> = { camila: 14, andres: 2, laura: 9, paola: 11, sara: 1 };

export const PROFILE_COVERS = ["1450778869180-41d0601e046e", "1548199973-03cce0bbc87b", "1530281700549-e82e7bf110d6", "1576201836106-db1758fd1c97"].map((id) => photo(id, 1200));

export const findPublicAccount = (userId: string) => PUBLIC_ACCOUNTS.find((item) => item.userId === userId);

/** Id of the public profile behind a display name; empty when there is none. */
export const publicUserIdByName = (name: string, members: CommunityMember[]) =>
  members.find((item) => item.name === name)?.id ?? PUBLIC_ACCOUNTS.find((item) => item.displayName === name)?.userId ?? "";

export interface ViewerIdentity {
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  roleBadge?: string | undefined;
  city: string;
}

/** Demo: a stable slice of the neighbors stands in for someone else's Manada. */
function demoManada(userId: string, members: CommunityMember[]) {
  const offset = [...userId].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return members.filter((item, index) => item.id !== userId && (index + offset) % 2 === 0).map((item) => item.id);
}

async function ownPets(): Promise<PublicCommunityPet[]> {
  const pets = await listPets();
  return pets.map(({ id, pawfindsId, name, breed, photoUrl }) => ({ id, pawfindsId, name, breed, photoUrl }));
}

const readProfileEdits = (): PublicProfileEdits => read<PublicProfileEdits>(PUBLIC_EDITS_KEY, [])[0] ?? {};

const testimonial = (memberId: string, text: string): ProfileTestimonial => {
  const { authorName, authorAvatar } = author(memberId);
  return { id: `testimonial-${memberId}-${text.length}`, authorName, authorAvatar, text };
};

const TESTIMONIALS: Record<string, ProfileTestimonial[]> = {
  [ME_ID]: [testimonial("paola", "Compartió la alerta de Thor a los cinco minutos."), testimonial("andres", "Siempre llega con agua extra a los paseos.")],
  camila: [testimonial("laura", "Nos ayudó a encontrar a Misu de noche."), testimonial("andres", "Sabe calmar a un peludo asustado.")],
  paola: [testimonial("sara", "Organiza las jornadas con un cariño enorme."), testimonial("camila", "Siempre responde cuando hay una alerta.")],
  "refugio-huellas": [testimonial("sara", "Adoptamos aquí y nos acompañaron todo el proceso."), testimonial("paola", "Transparentes con cada donación.")],
  "dra-natalia-ossa": [testimonial("laura", "Explica todo con paciencia."), testimonial("camila", "Atendió a un rescatado sin dudarlo.")],
  "org-huellas": [testimonial("paola", "Nos atendieron de madrugada y Thor quedó perfecto."), testimonial("andres", "Leyeron el microchip sin cobrar.")],
  "org-velvet": [testimonial("camila", "El baño sin estrés sí existe."), testimonial("laura", "Muy cuidadosos con los gatos nerviosos.")],
};

function medalsFor(rescues: number, badge: string): ProfileMedal[] {
  const medals: ProfileMedal[] = [];
  if (rescues > 0) medals.push("Guardián del Barrio");
  if (rescues >= 9 || badge === "Rescatista") medals.push("Rescatista");
  if (["Aliado Verificado", "Refugio Aliado", "Vet Verificado"].includes(badge)) medals.push("Aliado Verificado");
  return medals;
}

const extrasFor = (userId: string, rescues: number, badge: string) => ({
  coverPositionY: 50,
  avatarRing: "classic" as const,
  links: [] as ProfileLink[],
  accountType: "person" as const,
  visibility: "community" as const,
  medals: medalsFor(rescues, badge),
  testimonials: TESTIMONIALS[userId] ?? [],
});

export async function getPublicProfile(userId: string, viewer: ViewerIdentity): Promise<PublicCommunityProfile | null> {
  const members = listMembers();
  if (userId === ME_ID) {
    const edits = readProfileEdits();
    const badge = viewer.roleBadge ?? "Tutor";
    return {
      userId: ME_ID,
      displayName: viewer.name,
      handle: viewer.handle,
      ...extrasFor(ME_ID, 3, badge),
      liveStatus: edits.liveStatus ?? LIVE_STATUS_PRESETS[0]!,
      visibility: edits.visibility ?? "community",
      ...(edits.pinnedPostId ? { pinnedPostId: edits.pinnedPostId } : {}),
      avatarUrl: edits.avatarUrl || viewer.avatar,
      coverUrl: edits.coverUrl ?? PROFILE_COVERS[0]!,
      coverPositionY: edits.coverPositionY ?? 50,
      avatarRing: edits.avatarRing ?? "classic",
      links: edits.links ?? [],
      bio: edits.bio ?? "Tutor en la comunidad PawFinds.",
      city: edits.city ?? (viewer.city || "La Ceja"),
      badge,
      verified: viewer.verified,
      rescues: 3,
      manadaIds: members.filter((item) => item.relation === "friend").map((item) => item.id),
      pets: await ownPets(),
    };
  }
  const index = members.findIndex((item) => item.id === userId);
  const member = members[index];
  if (member) {
    return {
      userId,
      ...extrasFor(userId, MEMBER_RESCUES[userId] ?? 0, member.badge),
      liveStatus: member.badge === "Rescatista" ? "🛡️ Disponible para rescates" : `🟢 En paseo · ${member.park}`,
      displayName: member.name,
      handle: member.handle,
      avatarUrl: member.avatar,
      coverUrl: PROFILE_COVERS[index % PROFILE_COVERS.length]!,
      bio: `${member.petName} y yo. ${member.petTemperament}; nos encuentras en ${member.park}.`,
      city: `${member.neighborhood}, La Ceja`,
      badge: member.badge,
      verified: member.verified,
      rescues: MEMBER_RESCUES[userId] ?? 0,
      manadaIds: [...(member.relation === "friend" ? [ME_ID] : []), ...demoManada(userId, members)],
      pets: [{ name: member.petName, breed: member.petBreed, photoUrl: member.petAvatar }],
    };
  }
  const account = findPublicAccount(userId);
  if (!account) return null;
  const ally = ORGANIZATIONS.find((item) => item.id === userId);
  return {
    ...account,
    ...extrasFor(userId, account.rescues, account.badge),
    ...(ally ? { accountType: "organization" as const, organizationId: ally.id, pinnedPostId: `post-${ally.id}`, business: getBusinessInfo(ally.id)! } : {}),
    liveStatus: ally?.is24h ? "🏥 Abierto ahora · Urgencias 24h" : ally?.isOpenNow ? "🏥 Abierto ahora" : ally ? "🕒 Cerrado por ahora" : "🛡️ Disponible para rescates",
    verified: true,
    manadaIds: demoManada(userId, members),
    pets: [],
  };
}

export const MAX_PROFILE_LINKS = 3;

const LINK_HOSTS: Partial<Record<ProfileLinkKind, string>> = { instagram: "instagram.com", tiktok: "tiktok.com" };

/** Turns what the user typed (address, @handle or phone) into a safe http(s) link. */
export function normalizeProfileLink(kind: ProfileLinkKind, value: string): string {
  const text = value.trim();
  const digits = text.replace(/[\s()+-]/g, "");
  if (kind === "whatsapp" && /^\d{10,15}$/.test(digits)) return `https://wa.me/${digits.length === 10 ? "57" : ""}${digits}`;
  const host = LINK_HOSTS[kind];
  if (host && /^@[\w.]+$/.test(text)) return `https://${host}/${kind === "tiktok" ? text : text.slice(1)}`;

  let url: URL | null = null;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    url = null;
  }
  const domain = url?.hostname.replace(/^www\./, "") ?? "";
  const expected = kind === "whatsapp" ? ["wa.me", "api.whatsapp.com"] : host ? [host] : null;
  if (!url || !["http:", "https:"].includes(url.protocol) || !domain.includes(".") || (expected && !expected.includes(domain))) {
    throw new Error(kind === "whatsapp" ? "Escribe un número de WhatsApp válido." : kind === "web" ? "Escribe una dirección web válida." : `Escribe tu @usuario o un enlace de ${host}.`);
  }
  return url.toString();
}

export function savePublicProfileEdits(edits: PublicProfileEdits) {
  const next = { ...edits };
  if (next.links) next.links = next.links.slice(0, MAX_PROFILE_LINKS).map(({ kind, url }) => ({ kind, url: normalizeProfileLink(kind, url) }));
  if (next.coverPositionY !== undefined) next.coverPositionY = Math.min(100, Math.max(0, Math.round(next.coverPositionY)));
  write<PublicProfileEdits>(PUBLIC_EDITS_KEY, [{ ...readProfileEdits(), ...next }]);
}

const BUSINESS_KEY = "pawfinds:v1:community:business-info";
type BusinessRecord = BusinessInfo & { organizationId: string };

export function getBusinessInfo(organizationId: string): BusinessInfo | null {
  const organization = ORGANIZATIONS.find((item) => item.id === organizationId);
  if (!organization) return null;
  const saved = read<BusinessRecord>(BUSINESS_KEY, []).find((item) => item.organizationId === organizationId);
  const { address, hoursText, phone, whatsapp } = saved ?? { ...organization, address: `${organization.address}, ${organization.neighborhood}` };
  return { address, hoursText, phone, whatsapp };
}

/** Demo management: changes only what Comunidad shows on this device. */
export function saveBusinessInfo(organizationId: string, info: BusinessInfo) {
  const clean = { address: info.address.trim(), hoursText: info.hoursText.trim(), phone: info.phone.trim(), whatsapp: info.whatsapp.trim() };
  if (!clean.address || !clean.hoursText) throw new Error("La dirección y los horarios son obligatorios.");
  if ([clean.phone, clean.whatsapp].some((value) => value.replace(/\D/g, "").length < 7)) throw new Error("Revisa el teléfono y el WhatsApp.");
  const others = read<BusinessRecord>(BUSINESS_KEY, []).filter((item) => item.organizationId !== organizationId);
  write<BusinessRecord>(BUSINESS_KEY, [...others, { organizationId, ...clean }]);
}

/** Photo chosen for Comunidad only; empty when the account photo applies. */
export const getCommunityAvatar = () => (typeof window === "undefined" ? "" : readProfileEdits().avatarUrl ?? "");

export const getPinnedPostId = () => readProfileEdits().pinnedPostId ?? "";

export function togglePinnedPost(postId: string) {
  savePublicProfileEdits({ pinnedPostId: getPinnedPostId() === postId ? "" : postId });
}

/* ---------- Native ads from verified allies ---------- */

const HIDDEN_ADS_KEY = "pawfinds:v1:community:hidden-ads";
const SAVED_OFFERS_KEY = "pawfinds:v1:community:saved-offers";

function sponsoredAd(
  organizationId: string,
  data: Pick<SponsoredAd, "placement" | "title" | "body" | "benefit" | "cta"> & { videoUrl?: string },
): SponsoredAd[] {
  const ally = ORGANIZATIONS.find((item) => item.id === organizationId && item.verified);
  if (!ally) return [];
  const { videoUrl, ...copy } = data;
  return [{
    ...copy,
    id: `ad-${data.placement}-${ally.id}`,
    authorId: ally.id,
    organizationId: ally.id,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    mediaType: videoUrl ? "video" : "image",
    mediaUrl: videoUrl ?? ally.coverImage,
    thumbnailUrl: ally.coverImage,
    durationSec: videoUrl ? 10 : 0,
    advertiser: ally.name,
    neighborhood: ally.neighborhood,
    distanceKm: ally.distanceKm,
  }];
}

const SPONSORED_ADS: SponsoredAd[] = [
  ...sponsoredAd("org-huellas", {
    placement: "feed", videoUrl: "/RASTRO3.mp4", title: "Chequeo preventivo para tu peludo",
    body: "Consulta, vacunas y lectura de microchip en un solo lugar, cerca del Parque Principal.",
    benefit: "15% dcto. en consulta", cta: "Agendar consulta · 15% dcto.",
  }),
  ...sponsoredAd("org-velvet", { placement: "rail", title: "Spa Velvet Paws", body: "Baño y corte sin estrés", benefit: "20% dcto. en peluquería", cta: "Ver aliado" }),
  ...sponsoredAd("org-petmarket", { placement: "rail", title: "PetMarket La Ceja", body: "Compra y activa tu placa QR", benefit: "Activación asesorada", cta: "Ver aliado" }),
];

export const listSponsoredAds = (placement: SponsoredAd["placement"]) => SPONSORED_ADS.filter((ad) => ad.placement === placement);

export const listHiddenAds = () => read<string>(HIDDEN_ADS_KEY, []);
export const listSavedOffers = () => read<string>(SAVED_OFFERS_KEY, []);

export function setAdHidden(adId: string, hidden: boolean) {
  const others = listHiddenAds().filter((id) => id !== adId);
  write(HIDDEN_ADS_KEY, hidden ? [...others, adId] : others);
}

export function toggleSavedOffer(adId: string) {
  const current = listSavedOffers();
  write(SAVED_OFFERS_KEY, current.includes(adId) ? current.filter((id) => id !== adId) : [...current, adId]);
}

export function timeLabel(item: { createdAtLabel: string; createdAt?: string }) {
  if (!item.createdAt) return item.createdAtLabel;
  const minutes = Math.floor((Date.now() - new Date(item.createdAt).getTime()) / 60_000);
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  if (minutes < 1440) return `Hace ${Math.floor(minutes / 60)} h`;
  return `Hace ${Math.floor(minutes / 1440)} d`;
}

/* ---------- Simulated translation (demo): English to Spanish ---------- */

const ENGLISH_HINTS = new Set(
  "the and is are my our your we you they she it this that with for of to at was have just found looking anyone please thanks thank love happy cute good great today morning here home walk dog cat new".split(" "),
);

const PHRASES: [RegExp, string][] = [
  [/\bthank you so much\b/g, "muchísimas gracias"],
  [/\bthank you\b/g, "gracias"],
  [/\bgood morning\b/g, "buenos días"],
  [/\bso cute\b/g, "qué ternura"],
  [/\bso happy\b/g, "qué alegría"],
  [/\bwelcome home\b/g, "bienvenido a casa"],
  [/\bback home\b/g, "de vuelta en casa"],
  [/\blooking for\b/g, "buscando"],
  [/\bloves to\b/g, "le encanta"],
  [/\bat the park\b/g, "en el parque"],
  [/\bmy dog\b/g, "mi perro"],
  [/\bmy cat\b/g, "mi gato"],
];

const WORDS: Record<string, string> = {
  hi: "hola", hello: "hola", neighbors: "vecinos", neighbor: "vecino", thanks: "gracias", please: "por favor",
  the: "el", and: "y", is: "está", are: "están", my: "mi", our: "nuestro", your: "tu", we: "nosotros", you: "tú",
  he: "él", she: "ella", they: "ellos", this: "este", that: "ese", with: "con", for: "para", of: "de", to: "a",
  in: "en", at: "en", very: "muy", so: "tan", new: "nuevo", here: "aquí", home: "casa", today: "hoy",
  tomorrow: "mañana", morning: "mañana", walk: "paseo", park: "parque", dog: "perro", cat: "gato", puppy: "cachorro",
  love: "amor", loves: "ama", happy: "feliz", cute: "tierno", good: "buen", great: "gran", friendly: "amigable",
  play: "jugar", lost: "perdido", found: "encontrado", anyone: "alguien", help: "ayuda", collar: "collar",
};

/** Returns a rough Spanish version of an English text, or null when it does not look English. */
export function translateToSpanish(text: string): string | null {
  if (/[ñáéíóú¿¡]/i.test(text)) return null;
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  const hits = words.filter((word) => ENGLISH_HINTS.has(word)).length;
  if (hits < 2 && !(hits === 1 && words.length <= 3)) return null;
  const phrased = PHRASES.reduce((result, [pattern, spanish]) => result.replace(pattern, spanish), text.toLowerCase());
  const translated = phrased.replace(/[a-záéíóúñü']+/g, (word) => WORDS[word] ?? word);
  return translated.replace(/(^|[.!?]\s+)([a-záéíóúñ])/g, (_match, start: string, letter: string) => start + letter.toUpperCase());
}

/* ---------- Who reacted ---------- */

export interface CommunityReactor {
  member: CommunityMember;
  type: ReactionType;
}

/** Demo: spreads the known neighbors over the reaction counts, always the same way for a post. */
export function listReactors(post: CommunityPost, members: CommunityMember[]): CommunityReactor[] {
  const open = { ...post.reactions };
  if (post.userReaction) open[post.userReaction] -= 1;
  const pool = members.filter((item) => item.id !== post.authorId);
  const offset = [...post.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const types = Object.keys(NO_REACTIONS) as ReactionType[];
  return pool.flatMap((_item, index) => {
    const member = pool[(index + offset) % pool.length]!;
    const type = types.map((_type, step) => types[(index + step) % types.length]!).find((candidate) => open[candidate] > 0);
    if (!type) return [];
    open[type] -= 1;
    return [{ member, type }];
  });
}

/* ---------- Profile status, highlights, safety and creator panel ---------- */

export const LIVE_STATUS_PRESETS = ["🟢 En paseo · Parque Principal", "🛡️ Disponible para rescates", "🐾 Buscando compañeros de paseo", "🏠 En casa con mis peludos"];

const pastStory = (id: string, authorId: string, authorName: string, authorAvatar: string, album: string, image: string, caption: string, views: number): CommunityStory => ({
  id, authorId, authorName, authorAvatar, album, image, caption, views,
  audience: "community", kind: "moment", location: "La Ceja", createdAtLabel: "Archivo", viewed: true,
});

const ALBUM_SHOTS = {
  Rescates: ["1583337130417-3346a1be7dee", "Una noche larga con final feliz."],
  Paseos: ["1530281700549-e82e7bf110d6", "Paseo en manada por el parque."],
  "Mis Peludos": ["1543466835-00a7907e9de1", "Siesta merecida."],
  "Nuestro lugar": ["1450778869180-41d0601e046e", "Así recibimos a cada peludo."],
} as const;

/** The user's past stories; the seeded ones stay out of the stories bar. */
export function listStoryArchive(viewer: { name: string; avatar: string }): CommunityStory[] {
  const past = (["Rescates", "Paseos", "Mis Peludos"] as const).map((album) =>
    pastStory(`archive-${album}`, ME_ID, viewer.name, viewer.avatar, album, photo(ALBUM_SHOTS[album][0]), ALBUM_SHOTS[album][1], 120 + album.length * 11),
  );
  return [...listStories().filter((story) => story.authorId === ME_ID), ...past];
}

const DEFAULT_HIGHLIGHTS = ["archive-Rescates", "archive-Paseos", "archive-Mis Peludos"];

const albumOf = (story: CommunityStory) => story.album ?? "Momentos";

/** Until the user edits them, highlights are the chosen stories grouped by album. */
function listHighlightCollections(): HighlightCollection[] {
  const edits = readProfileEdits();
  if (edits.highlights) return edits.highlights;
  const chosen = edits.highlightedStoryIds ?? DEFAULT_HIGHLIGHTS;
  const stories = listStoryArchive({ name: "", avatar: "" }).filter((story) => chosen.includes(story.id));
  return [...new Set(stories.map(albumOf))].map((title) => {
    const storyIds = stories.filter((story) => albumOf(story) === title).map((story) => story.id);
    return { id: title, title, storyIds, coverStoryId: storyIds[0]! };
  });
}

export const listHighlightedStoryIds = () => listHighlightCollections().flatMap((item) => item.storyIds);

export function toggleHighlightedStory(storyId: string) {
  const current = listHighlightCollections();
  if (current.some((item) => item.storyIds.includes(storyId))) {
    savePublicProfileEdits({
      highlights: current.flatMap((item) => {
        const storyIds = item.storyIds.filter((id) => id !== storyId);
        if (!storyIds.length) return [];
        return [{ ...item, storyIds, coverStoryId: storyIds.includes(item.coverStoryId) ? item.coverStoryId : storyIds[0]! }];
      }),
    });
    return;
  }
  const story = listStoryArchive({ name: "", avatar: "" }).find((item) => item.id === storyId);
  if (!story) throw new Error("Esa historia ya no está disponible.");
  const target = current.find((item) => item.title === albumOf(story));
  savePublicProfileEdits({
    highlights: target
      ? current.map((item) => (item === target ? { ...item, storyIds: [...item.storyIds, storyId] } : item))
      : [...current, { id: newId("highlight"), title: albumOf(story), storyIds: [storyId], coverStoryId: storyId }],
  });
}

/** Creates a highlight, or updates the one with the same id. */
export function saveHighlight(input: Omit<HighlightCollection, "id"> & { id?: string }) {
  const title = input.title.trim();
  if (!title) throw new Error("Ponle un nombre al destacado.");
  if (!input.storyIds.length) throw new Error("Elige al menos una historia.");
  const current = listHighlightCollections();
  const saved: HighlightCollection = {
    id: input.id ?? newId("highlight"),
    title,
    storyIds: input.storyIds,
    coverStoryId: input.storyIds.includes(input.coverStoryId) ? input.coverStoryId : input.storyIds[0]!,
  };
  savePublicProfileEdits({ highlights: input.id ? current.map((item) => (item.id === input.id ? saved : item)) : [...current, saved] });
}

export function deleteHighlight(id: string) {
  savePublicProfileEdits({ highlights: listHighlightCollections().filter((item) => item.id !== id) });
}

export function listProfileHighlights(profile: { userId: string; displayName: string; avatarUrl: string; accountType: "person" | "organization" }): ProfileHighlight[] {
  let collections: HighlightCollection[];
  let stories: CommunityStory[];
  if (profile.userId === ME_ID) {
    collections = listHighlightCollections();
    stories = listStoryArchive({ name: profile.displayName, avatar: profile.avatarUrl });
  } else {
    const albums = profile.accountType === "organization" ? (["Nuestro lugar", "Rescates"] as const) : (["Rescates", "Paseos"] as const);
    stories = albums.map((album) => pastStory(`highlight-${profile.userId}-${album}`, profile.userId, profile.displayName, profile.avatarUrl, album, photo(ALBUM_SHOTS[album][0]), ALBUM_SHOTS[album][1], 0));
    collections = stories.map((story) => ({ id: story.id, title: albumOf(story), storyIds: [story.id], coverStoryId: story.id }));
  }
  return collections.flatMap((collection) => {
    const items = collection.storyIds
      .flatMap((id) => stories.find((story) => story.id === id) ?? [])
      .map((story) => ({ ...story, album: collection.title }));
    const coverStory = items.find((story) => story.id === collection.coverStoryId) ?? items[0];
    return coverStory ? [{ id: collection.id, title: collection.title, cover: coverStory.image, coverStory, stories: items }] : [];
  });
}

const ONLINE_MEMBERS = new Set(["camila", "paola", "sara"]);
export const isMemberOnline = (id: string) => id === ME_ID || ONLINE_MEMBERS.has(id);

const BLOCKED_KEY = "pawfinds:v1:community:blocked";
const PROFILE_REPORTS_KEY = "pawfinds:v1:community:profile-reports";

export const listBlockedProfiles = () => read<string>(BLOCKED_KEY, []);

/** Blocking also mutes, so the feed stops showing that author. */
export function setProfileBlocked(author: MutedAuthor, blocked: boolean) {
  const others = listBlockedProfiles().filter((id) => id !== author.id);
  write(BLOCKED_KEY, blocked ? [...others, author.id] : others);
  if (blocked) muteAuthor(author);
  else unmuteAuthor(author.id);
}

export const listProfileReports = () => read<{ userId: string; reason: string }>(PROFILE_REPORTS_KEY, []);

export function reportProfile(userId: string, reason: string) {
  write(PROFILE_REPORTS_KEY, [...read<{ userId: string; reason: string }>(PROFILE_REPORTS_KEY, []), { userId, reason }]);
}

/** Demo figures, except the Short average, which comes from the user's Shorts. */
export function getCreatorAnalytics(): CreatorAnalytics {
  const average = (values: number[]) => (values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0);
  return {
    shortViews: average(listShorts().filter((short) => short.authorId === ME_ID).map((short) => short.views)),
    storyViews: average(listStoryArchive({ name: "", avatar: "" }).flatMap((story) => (story.views ? [story.views] : []))),
    promotedViews: 0,
    weeklyReach: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day, index) => ({ day, value: [86, 112, 97, 140, 165, 231, 198][index]! })),
  };
}
