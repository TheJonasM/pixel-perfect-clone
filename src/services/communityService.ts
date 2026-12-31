import { MOCK_ALERTS } from "@/data/mockAlerts";
import type {
  CommunityComment,
  CommunityGif,
  CommunityMember,
  CommunityPost,
  CommunityRelation,
  CommunityStory,
  CommunityTrack,
  ReactionType,
} from "@/types/community";

const MEMBERS_KEY = "pawfinds:v1:community-members";
const STORIES_KEY = "pawfinds:v1:community-stories";
const POSTS_KEY = "pawfinds:v1:community-posts";
export const COMMUNITY_CHANGE_EVENT = "pawfinds:community-change";
export const ME_ID = "me";
/** sessionStorage key the messages module reads to open a conversation. */
export const MESSAGE_TARGET_KEY = "friendId";
const NO_REACTIONS: Record<ReactionType, number> = { love: 0, paw: 0, joy: 0, support: 0 };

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
    reactions: { love: 48, paw: 19, joy: 22, support: 9 },
    saved: false,
    comments: [
      { id: "comment-1", authorName: "Camila Restrepo", authorAvatar: face("1494790108377-be9c29b29330"), text: "Qué alivio tan grande. Abrazo para Thor.", createdAtLabel: "Hace 40 min" },
      { id: "comment-2", authorName: "Andrés Mejía", authorAvatar: face("1507003211169-0a1dd7228f2d"), gifUrl: "gif-party", createdAtLabel: "Hace 32 min" },
      { id: "comment-3", authorName: "Emma Walker", authorAvatar: face("1580489944761-15a19d654956"), text: "So happy Thor is back home! What a great neighborhood.", translation: "¡Qué alegría que Thor esté de vuelta en casa! Qué gran vecindario.", createdAtLabel: "Hace 20 min" },
    ],
    createdAtLabel: "Hace 1 h",
  },
  {
    id: "post-moment",
    ...postAuthor("camila"),
    audience: "friends",
    category: "moment",
    petTag: petTag("camila"),
    text: "Mañana de parque con la mejor compañía. Volvimos con barro hasta las orejas y cero arrepentimientos.",
    mediaType: "image",
    mediaUrl: photo("1548199973-03cce0bbc87b", 1200),
    musicTrack: TRACK_CATALOG[1]!,
    reactions: { love: 22, paw: 11, joy: 14, support: 0 },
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
    reactions: { love: 12, paw: 9, joy: 4, support: 2 },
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
    text: "Armemos manada: paseo tranquilo para que los peludos socialicen. Traigan correa, agua y bolsitas.",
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
    reactions: { love: 17, paw: 13, joy: 8, support: 2 },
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
    reactions: { love: 35, paw: 27, joy: 6, support: 12 },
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
    reactions: { love: 11, paw: 7, joy: 5, support: 3 },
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

export function listStories() {
  const stored = read(STORIES_KEY, seedStories);
  return [...stored, ...seedStories.filter((seed) => !stored.some((story) => story.id === seed.id))];
}

export function listPosts(): CommunityPost[] {
  const posts = read(POSTS_KEY, seedPosts).map((post) => {
    const seed = seedPosts.find((item) => item.id === post.id);
    const seedComments = seed?.comments ?? [];
    return {
      ...post,
      reactions: { ...NO_REACTIONS, ...seed?.reactions, ...post.reactions },
      comments: [
        ...seedComments.map((item) => post.comments.find((comment) => comment.id === item.id) ?? item),
        ...post.comments.filter((comment) => !seedComments.some((item) => item.id === comment.id)),
      ],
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
  patch(POSTS_KEY, listPosts(), id, change);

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

export function createPost(
  input: Omit<CommunityPost, "id" | "reactions" | "saved" | "comments" | "createdAt" | "createdAtLabel">,
) {
  write(POSTS_KEY, [
    {
      ...input,
      id: newId("post"),
      reactions: { ...NO_REACTIONS },
      saved: false,
      comments: [],
      createdAt: new Date().toISOString(),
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

export function addComment(
  postId: string,
  input: Pick<CommunityComment, "authorName" | "authorAvatar" | "text" | "gifUrl" | "imageUrl">,
) {
  const comment: CommunityComment = { ...input, id: newId("comment"), createdAt: new Date().toISOString(), createdAtLabel: "Ahora" };
  patchPost(postId, (post) => ({ ...post, comments: [...post.comments, comment] }));
}

export function reportPost(postId: string) {
  patchPost(postId, (post) => ({ ...post, reported: true }));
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
