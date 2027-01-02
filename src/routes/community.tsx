import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import {
  ArrowRight, CalendarDays, HeartHandshake, ImagePlay, ImagePlus, MapPin, Music2, Plus, QrCode, SearchX, Users,
  Volume2, VolumeX, X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AllyCarousel } from "@/components/community/AllyCarousel";
import { CommunityModal } from "@/components/community/CommunityModal";
import { CreatePostModal, type ComposerTool } from "@/components/community/CreatePostModal";
import { MiniPlayerHost } from "@/components/community/CommunityVideoPlayer";
import { CreateShortModal } from "@/components/community/CreateShortModal";
import { EventPreviewModal } from "@/components/community/EventPreviewModal";
import { ManadaModal, type ManadaTab } from "@/components/community/ManadaModal";
import { PostCard } from "@/components/community/PostCard";
import { RightRailAds } from "@/components/community/RightRailAds";
import { attempt, Avatar, NoticeHost, notify, Photo, RelationButton, useMe } from "@/components/community/shared";
import { ShortsShelf } from "@/components/community/ShortsShelf";
import { ShortsViewerModal } from "@/components/community/ShortsViewerModal";
import { SponsoredFeedAd } from "@/components/community/SponsoredFeedAd";
import { StoriesBar } from "@/components/community/StoriesBar";
import { primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { useTerritory } from "@/contexts/TerritoryContext";
import { setCommunityPrefs, useCommunityPrefs } from "@/lib/communityPrefs";
import { playReactionSound } from "@/lib/communitySounds";
import {
  COMMUNITY_CHANGE_EVENT, listHiddenAds, listMembers, listMutedAuthors, listPublicPosts, listReactors, listSavedOffers,
  listPublicShorts, listSponsoredAds, listStories, ME_ID, NEXT_EVENT, setPostHidden, unmuteAuthor, WEEKLY_REUNIONS, type MutedAuthor,
} from "@/services/communityService";
import type { CommunityMember, CommunityPost, CommunityShort, CommunityStory } from "@/types/community";

type FeedTab = "forYou" | "manada" | "nearby" | "saved" | "shorts";

const TABS: { value: FeedTab; label: string }[] = [
  { value: "forYou", label: "Para ti" },
  { value: "manada", label: "Tu Manada" },
  { value: "nearby", label: "Cerca de ti" },
  { value: "shorts", label: "Shorts" },
  { value: "saved", label: "Guardados" },
];

/** Towns whose neighbors count as close to the demo content, which is set in La Ceja. */
const NEARBY_TOWNS = ["La Ceja", "Rionegro", "El Retiro", "Todo el mundo", "Ubicación actual"];

export const Route = createFileRoute("/community")({
  validateSearch: (search: Record<string, unknown>): { post?: string; short?: string; invite?: string; tab?: FeedTab } => {
    const tab = TABS.find((item) => item.value === search["tab"])?.value;
    return {
      ...(typeof search["post"] === "string" ? { post: search["post"] } : {}),
      ...(typeof search["short"] === "string" ? { short: search["short"] } : {}),
      ...(typeof search["invite"] === "string" ? { invite: search["invite"] } : {}),
      ...(tab ? { tab } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Comunidad — PawFinds" }] }),
  component: CommunityPage,
});

const QUICK_TOOLS = [
  { tool: "media", label: "Foto/Video", icon: ImagePlus, color: "text-emerald-500" },
  { tool: "gif", label: "GIF", icon: ImagePlay, color: "text-violet-500" },
  { tool: "music", label: "Canción", icon: Music2, color: "text-rose-500" },
] as const;

/** Feed positions, counted in publications. */
const SPONSOR_AFTER = 1;
const AD_AFTER = 3;

interface CommunityData {
  members: CommunityMember[];
  posts: CommunityPost[];
  stories: CommunityStory[];
  muted: MutedAuthor[];
  shorts: CommunityShort[];
  hiddenAds: string[];
  savedOffers: string[];
}

function QuickPublish({ onOpen }: { onOpen: (tool?: ComposerTool) => void }) {
  const me = useMe();

  return (
    <section aria-label="Publicar" className="pf-bento-panel space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar src={me.avatar} name={me.name} className="h-10 w-10" />
        <button type="button" onClick={() => onOpen()} className="min-w-0 flex-1 truncate rounded-full bg-slate-100/90 px-4 py-2.5 text-left text-sm text-slate-500 transition hover:bg-slate-200/80 dark:bg-white/[0.06] dark:text-slate-400 dark:hover:bg-white/[0.1]">
          ¿Qué quieres compartir hoy con la comunidad?
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1 border-t border-slate-200/70 pt-2 dark:border-white/10">
        {QUICK_TOOLS.map((item) => (
          <button key={item.tool} type="button" onClick={() => onOpen(item.tool)} className="group flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]">
            <item.icon className={`h-4 w-4 transition-transform group-hover:scale-125 ${item.color}`} /> {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function NextEventCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpen} className="pf-bento-panel group block w-full space-y-3 p-5 text-left">
      <span className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <CalendarDays className="h-5 w-5 text-violet-500" /> Próximo Evento
      </span>
      <span className="flex gap-3">
        <span className="grid h-14 w-14 shrink-0 content-center rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] text-center leading-none text-white transition group-hover:-rotate-6">
          <span className="text-[10px] font-bold">{NEXT_EVENT.weekday}</span>
          <span className="text-xl font-extrabold">{NEXT_EVENT.day}</span>
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-snug text-slate-900 dark:text-white">{NEXT_EVENT.title}</span>
          <span className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><MapPin className="h-3.5 w-3.5 text-rose-500" /> {NEXT_EVENT.place}</span>
        </span>
      </span>
      <span className="flex items-center gap-2">
        <span className="flex -space-x-2">
          {NEXT_EVENT.attendees.map((person) => (
            <Avatar key={person.name} src={person.avatar} name={person.name} className="h-7 w-7 ring-2 ring-white dark:ring-slate-900" />
          ))}
        </span>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">+{NEXT_EVENT.neighbors} vecinos</span>
      </span>
      <span className="flex items-center justify-center gap-1.5 rounded-full border border-violet-200 py-2 text-xs font-bold text-violet-700 transition group-hover:border-violet-400 group-hover:bg-violet-50 dark:border-violet-300/25 dark:text-violet-200 dark:group-hover:bg-violet-500/15">
        Ver adelanto <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </button>
  );
}

function ReunionModal({ reunion, onClose, onSeeAll }: { reunion: (typeof WEEKLY_REUNIONS)[number]; onClose: () => void; onSeeAll: () => void }) {
  return (
    <CommunityModal
      title={`${reunion.pet} volvió a casa`}
      description={`${reunion.neighborhood} · ${reunion.time}`}
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white"><HeartHandshake className="h-5 w-5" /></span>}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cerrar</button>
          <button type="button" onClick={onSeeAll} className={primaryButtonClass}>Ver reencuentros</button>
        </>
      }
    >
      <div className="space-y-4">
        <Photo src={reunion.image} alt={reunion.pet} className="h-64 w-full rounded-2xl" />
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{reunion.story}</p>
      </div>
    </CommunityModal>
  );
}

function CommunityPage() {
  const { post: sharedPostId, short: sharedShortId, invite, tab = "forYou" } = Route.useSearch();
  const navigate = useNavigate();
  const { territory } = useTerritory();
  const prefs = useCommunityPrefs();
  const [data, setData] = useState<CommunityData | null>(null);
  const [failed, setFailed] = useState(false);
  const [onlyReunions, setOnlyReunions] = useState(false);
  const [hashtag, setHashtag] = useState("");
  // Posts hidden on earlier visits stay out; ones hidden now can still be undone.
  const [hiddenBefore, setHiddenBefore] = useState<string[] | null>(null);
  const [composer, setComposer] = useState<{ tool?: ComposerTool } | null>(null);
  const [manada, setManada] = useState<ManadaTab | null>(null);
  const [reunion, setReunion] = useState<(typeof WEEKLY_REUNIONS)[number] | null>(null);
  const [eventPreview, setEventPreview] = useState(false);
  const [viewerStart, setViewerStart] = useState<string | null>(null);
  const [creatingShort, setCreatingShort] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const posts = listPublicPosts();
        setData({
          members: listMembers(), posts, stories: listStories(), muted: listMutedAuthors(),
          shorts: listPublicShorts(), hiddenAds: listHiddenAds(), savedOffers: listSavedOffers(),
        });
        setHiddenBefore((current) => current ?? posts.filter((post) => post.hidden).map((post) => post.id));
        setFailed(false);
      } catch (error) {
        console.error("No se pudo cargar la comunidad.", error);
        setFailed(true);
      }
    };
    load();
    window.addEventListener(COMMUNITY_CHANGE_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(COMMUNITY_CHANGE_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const loaded = data !== null;
  useEffect(() => {
    if (loaded && sharedPostId) document.getElementById(sharedPostId)?.scrollIntoView({ block: "start" });
  }, [loaded, sharedPostId]);

  useEffect(() => {
    if (!loaded || !sharedShortId) return;
    if (listPublicShorts().some((item) => item.id === sharedShortId && !item.hidden)) setViewerStart(sharedShortId);
    else notify("Ese Short ya no está disponible.");
  }, [loaded, sharedShortId]);

  useEffect(() => {
    if (invite) notify(`Invitación de @${invite}. En esta demo las conexiones no viajan entre dispositivos.`);
  }, [invite]);

  const members = data?.members ?? [];
  const friends = members.filter((member) => member.relation === "friend");
  const requests = members.filter((member) => member.relation === "pending_incoming");
  const suggestions = members.filter((member) => member.relation === "suggested").slice(0, 2);
  const friendIds = new Set(friends.map((member) => member.id));
  const isMineOrFriend = (authorId: string) => authorId === ME_ID || friendIds.has(authorId);
  const canSee = (item: { audience: string; authorId: string }) => item.audience === "community" || isMineOrFriend(item.authorId);
  const openComposer = (tool?: ComposerTool) => setComposer(tool ? { tool } : {});
  const toggleSound = () => {
    const enabled = !prefs.reactionSounds;
    setCommunityPrefs({ reactionSounds: enabled });
    if (enabled) playReactionSound("love");
  };
  const showTab = (next: FeedTab) => {
    setOnlyReunions(false);
    setHashtag("");
    void navigate({ to: "/community", search: next === "forYou" ? {} : { tab: next }, replace: true, resetScroll: false });
  };
  const showHashtag = (next: string) => {
    showTab("forYou");
    setHashtag(next);
  };
  const showReunions = () => {
    showTab("forYou");
    setOnlyReunions(true);
    setReunion(null);
  };

  const mutedIds = new Set((data?.muted ?? []).map((author) => author.id));
  const lastMuted = data?.muted.at(-1);
  const friendReaction = (post: CommunityPost) => listReactors(post, members).find(({ member }) => friendIds.has(member.id));
  const isNearby = (post: CommunityPost) => {
    const place = post.location ?? members.find((member) => member.id === post.authorId)?.neighborhood;
    return Boolean(place) && (NEARBY_TOWNS.includes(territory.municipality) || place!.includes(territory.municipality));
  };
  const matches = (post: CommunityPost) => {
    if (onlyReunions) return post.category === "reunion";
    if (hashtag) return post.text.toLocaleLowerCase("es").split(/[^\p{L}\p{N}_#]+/u).includes(hashtag.toLocaleLowerCase("es"));
    if (tab === "manada") return isMineOrFriend(post.authorId) || Boolean(friendReaction(post));
    if (tab === "nearby") return isNearby(post);
    if (tab === "saved") return Boolean(post.saved);
    return true;
  };
  const posts = (data?.posts ?? [])
    .filter(canSee)
    .filter((post) => !mutedIds.has(post.authorId) && !(post.hidden && hiddenBefore?.includes(post.id)))
    .filter(matches);
  const filterLabel = onlyReunions ? "Reencuentros" : hashtag;
  /** Index of the post after which an insert goes; short feeds get it at the end. */
  const slot = (after: number) => (tab === "forYou" && !filterLabel ? Math.min(after, posts.length) - 1 : -1);
  const sponsorIndex = slot(SPONSOR_AFTER);
  const adIndex = slot(AD_AFTER);
  const shorts = (data?.shorts ?? []).filter((short) => !short.hidden && canSee(short) && !mutedIds.has(short.authorId));
  const feedAd = listSponsoredAds("feed")[0];
  const railAds = listSponsoredAds("rail").filter((ad) => data && !data.hiddenAds.includes(ad.id));
  const closeViewer = () => {
    setViewerStart(null);
    if (sharedShortId) void navigate({ to: "/community", search: tab === "forYou" ? {} : { tab }, replace: true, resetScroll: false });
  };
  const context = (post: CommunityPost) => {
    if (tab !== "manada" || filterLabel || isMineOrFriend(post.authorId)) return undefined;
    const reaction = friendReaction(post);
    return reaction ? `A ${reaction.member.name.split(" ")[0]} le gustó esto` : undefined;
  };

  return (
    <AppShell>
      <div aria-hidden="true" className="pf-social-aura pointer-events-none fixed bottom-0 left-0 right-0 top-16 -z-10 overflow-hidden lg:left-64">
        <span className="pf-halo pf-halo-lavender" />
        <span className="pf-halo pf-halo-coral" />
        <span className="pf-halo pf-halo-sky" />
      </div>
      <div className="pf-social mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Comunidad</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Historias, reencuentros y tu círculo en La Ceja</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Sonidos de reacciones"
              aria-pressed={prefs.reactionSounds}
              data-tip={prefs.reactionSounds ? "Sonido activado · silenciar" : "Sonido desactivado · activar"}
              onClick={toggleSound}
              className="pf-tip grid h-10 w-10 place-items-center rounded-full border border-slate-200/95 bg-white/80 text-violet-600 transition hover:border-violet-300 dark:border-white/10 dark:bg-white/[0.04] dark:text-violet-300"
            >
              {prefs.reactionSounds ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => setManada(requests.length ? "requests" : "friends")} className={`${secondaryButtonClass} bg-white/80 dark:bg-white/[0.04]`}>
              <Users className="h-4 w-4" /> Tu Manada
              {requests.length ? (
                <span aria-label={`${requests.length} solicitudes pendientes`} className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] text-white">{requests.length}</span>
              ) : null}
            </button>
            <button type="button" onClick={() => openComposer()} className={primaryButtonClass}>
              <Plus className="h-4 w-4" /> Publicar
            </button>
          </div>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-8">
            <StoriesBar
              stories={(data?.stories ?? []).filter(canSee).filter((story) => !mutedIds.has(story.authorId))}
              shorts={shorts}
              members={members}
              onOpenShort={setViewerStart}
              onCreateShort={() => setCreatingShort(true)}
            />
            <QuickPublish onOpen={openComposer} />

            <div role="tablist" aria-label="Filtrar publicaciones" className="flex gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {TABS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  onClick={() => showTab(item.value)}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${tab === item.value ? "border-slate-900 bg-slate-900 text-white dark:border-violet-300/50 dark:bg-violet-500/25 dark:text-violet-100" : "border-slate-200/95 bg-white/90 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {filterLabel ? (
              <div className="pf-bento-panel flex items-center gap-2 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Filtrando por
                <button type="button" aria-label={`Quitar filtro ${filterLabel}`} onClick={() => showTab("forYou")} className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 font-bold text-white">
                  {filterLabel} <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            {lastMuted ? (
              <div className="pf-bento-panel flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Silenciaste a {lastMuted.name}{mutedIds.size > 1 ? ` · ${mutedIds.size} usuarios silenciados` : ""}</span>
                <span className="flex gap-3 font-bold text-violet-600 dark:text-violet-300">
                  <button type="button" onClick={() => attempt(() => unmuteAuthor(lastMuted.id))} className="hover:underline">Deshacer</button>
                  {mutedIds.size > 1 ? <button type="button" onClick={() => attempt(() => unmuteAuthor())} className="hover:underline">Restablecer</button> : null}
                </span>
              </div>
            ) : null}

            {failed ? (
              <p role="alert" className="pf-bento-panel p-6 text-sm font-semibold text-rose-600 dark:text-rose-300">No pudimos leer los datos guardados de la comunidad.</p>
            ) : !data ? (
              <div className="h-96 animate-pulse rounded-3xl bg-muted" />
            ) : tab === "shorts" && !filterLabel ? (
              <ShortsShelf shorts={shorts} members={members} onOpen={setViewerStart} onCreate={() => setCreatingShort(true)} />
            ) : posts.length ? (
              posts.map((post, index) => (
                <Fragment key={post.id}>
                  {post.hidden ? (
                    <div className="pf-bento-panel flex items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Publicación ocultada
                      <button type="button" onClick={() => attempt(() => setPostHidden(post.id, false))} className="font-bold text-violet-600 hover:underline dark:text-violet-300">Deshacer</button>
                    </div>
                  ) : (
                    <PostCard post={post} member={members.find((member) => member.id === post.authorId)} members={members} context={context(post)} onHashtag={showHashtag} />
                  )}
                  {index === sponsorIndex ? <AllyCarousel /> : null}
                  {index === adIndex && feedAd ? (
                    <SponsoredFeedAd ad={feedAd} hidden={data.hiddenAds.includes(feedAd.id)} saved={data.savedOffers.includes(feedAd.id)} />
                  ) : null}
                </Fragment>
              ))
            ) : (
              <div className="pf-bento-panel flex flex-col items-center gap-3 p-10 text-center">
                <SearchX className="h-10 w-10 text-violet-400" />
                <p className="font-bold text-slate-900 dark:text-white">{tab === "saved" && !filterLabel ? "Aún no has guardado publicaciones" : tab === "nearby" && !filterLabel ? `Aún no hay publicaciones cerca de ${territory.municipality}` : "Todavía no hay publicaciones aquí"}</p>
                <button type="button" onClick={() => showTab("forYou")} className={secondaryButtonClass}>Volver a Para ti</button>
              </div>
            )}
          </div>

          <aside className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0 space-y-5 lg:sticky lg:top-20 lg:col-span-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:-mx-2 lg:px-2 lg:pb-2 lg:pt-1">
            <section className="pf-bento-panel space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold text-slate-900 dark:text-white">Tu Manada</h2>
                <button type="button" aria-label="Ver mis amigos" onClick={() => setManada("friends")} className="flex -space-x-2 rounded-full transition hover:scale-105">
                  {friends.slice(0, 4).map((member) => (
                    <Avatar key={member.id} src={member.avatar} name={member.name} className="h-8 w-8 ring-2 ring-white dark:ring-slate-900" />
                  ))}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{friends.length} {friends.length === 1 ? "amigo conectado" : "amigos conectados"}</p>
              {requests.length ? (
                <button type="button" onClick={() => setManada("requests")} className="group flex w-full items-center justify-between rounded-2xl bg-rose-50 px-3 py-2 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20">
                  {requests.length} {requests.length === 1 ? "solicitud pendiente" : "solicitudes pendientes"}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              ) : null}
              {suggestions.length ? (
                <ul className="space-y-1">
                  {suggestions.map((member) => (
                    <li key={member.id} className="-mx-2 flex items-center gap-2.5 rounded-2xl p-2 transition hover:bg-slate-100/80 dark:hover:bg-white/[0.05]">
                      <Avatar src={member.avatar} name={member.name} className="h-9 w-9" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{member.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{member.petName} · {member.petBreed}</p>
                      </div>
                      <RelationButton member={member} />
                    </li>
                  ))}
                </ul>
              ) : null}
              <button type="button" onClick={() => setManada("qr")} className="flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:text-violet-500 dark:text-violet-300">
                <QrCode className="h-4 w-4" /> Abrir Tu Manada y Mi QR
              </button>
            </section>

            <NextEventCard onOpen={() => setEventPreview(true)} />

            <RightRailAds ads={railAds} />

            <section className="pf-bento-panel pf-card-accent space-y-2 p-5">
              <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <HeartHandshake className="h-5 w-5 text-emerald-500" /> Reencuentros de la semana
              </h2>
              <ul className="space-y-1">
                {WEEKLY_REUNIONS.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => setReunion(item)} className="group -mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-2xl p-2 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-400/10">
                      <Photo src={item.image} alt={item.pet} className="h-12 w-12 shrink-0 rounded-2xl transition group-hover:scale-105" />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-slate-900 dark:text-white">{item.pet} · <span className="font-semibold text-emerald-600 dark:text-emerald-300">{item.time}</span></span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{item.detail}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>

      {composer ? (
        <CreatePostModal
          {...(composer.tool ? { initialTool: composer.tool } : {})}
          onClose={() => setComposer(null)}
          onCreated={() => showTab("forYou")}
        />
      ) : null}
      {manada ? <ManadaModal members={members} initialTab={manada} onClose={() => setManada(null)} /> : null}
      {reunion ? <ReunionModal reunion={reunion} onClose={() => setReunion(null)} onSeeAll={showReunions} /> : null}
      {eventPreview ? <EventPreviewModal onClose={() => setEventPreview(false)} /> : null}
      {viewerStart ? <ShortsViewerModal shorts={shorts} members={members} startId={viewerStart} onClose={closeViewer} /> : null}
      {creatingShort ? (
        <CreateShortModal
          onClose={() => setCreatingShort(false)}
          onCreated={(id) => {
            setCreatingShort(false);
            setViewerStart(id);
          }}
        />
      ) : null}
      <MiniPlayerHost />
      <NoticeHost />
    </AppShell>
  );
}
