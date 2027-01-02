import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft, Ban, CalendarDays, Check, Clock, Eye, Images, Lock, MapPin, MessageCircle, Pin, Play, SearchX, UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import {
  COMMUNITY_CHANGE_EVENT, getPublicProfile, isInterestedInEvent, listBlockedProfiles, listMembers, listPublicPosts,
  listProfileHighlights, listPublicShorts, ME_ID, NEXT_EVENT, setPostHidden, setProfileBlocked, setRelation,
} from "@/services/communityService";
import type { CommunityMember, CommunityPost, CommunityShort, ProfileHighlight, PublicCommunityProfile } from "@/types/community";
import { MiniPlayerHost } from "./CommunityVideoPlayer";
import { CreatorPanel } from "./CreatorPanel";
import { EventPreviewModal } from "./EventPreviewModal";
import { PostCard } from "./PostCard";
import { ProfileHeader, StatusModal } from "./ProfileHeader";
import { ProfileHighlights, StoryArchiveModal } from "./ProfileHighlights";
import { ProfileSidebar } from "./ProfileSidebar";
import { attempt, Avatar, AVATAR_FLOAT, NoticeHost, notify, Photo, useMe } from "./shared";
import { ShortCard } from "./ShortsShelf";
import { ShortsViewerModal } from "./ShortsViewerModal";

type ProfileTab = "posts" | "media" | "shorts" | "events" | "manada" | "saved" | "creator";

const TABS: { value: ProfileTab; label: string; private?: boolean }[] = [
  { value: "posts", label: "Publicaciones" },
  { value: "media", label: "Fotos y Videos" },
  { value: "shorts", label: "Shorts" },
  { value: "events", label: "Eventos" },
  { value: "manada", label: "Manada" },
  { value: "saved", label: "Guardados", private: true },
  { value: "creator", label: "Panel de Creador", private: true },
];

interface ProfileData {
  profile: PublicCommunityProfile | null;
  members: CommunityMember[];
  posts: CommunityPost[];
  shorts: CommunityShort[];
  highlights: ProfileHighlight[];
  blocked: boolean;
  attending: boolean;
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="pf-bento-panel flex flex-col items-center gap-3 p-10 text-center">
      <SearchX className="h-10 w-10 text-violet-400" />
      <p className="text-sm font-bold text-slate-900 dark:text-white">{children}</p>
    </div>
  );
}

function ManadaButton({ member }: { member: CommunityMember }) {
  if (member.relation === "friend") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
        En tu Manada <Check className="h-4 w-4" />
      </span>
    );
  }
  if (member.relation === "pending_outgoing") {
    return (
      <button type="button" onClick={() => attempt(() => setRelation(member.id, "suggested"), "Solicitud cancelada")} className={secondaryButtonClass}>
        <Clock className="h-4 w-4" /> Solicitud pendiente · Cancelar
      </button>
    );
  }
  const incoming = member.relation === "pending_incoming";
  return (
    <button
      type="button"
      onClick={() => attempt(
        () => setRelation(member.id, incoming ? "friend" : "pending_outgoing"),
        incoming ? `${member.name} ya está en tu Manada` : `Solicitud enviada a ${member.name}`,
      )}
      className={primaryButtonClass}
    >
      <UserPlus className="h-4 w-4" /> {incoming ? "Aceptar en Mi Manada" : "Agregar a Mi Manada"}
    </button>
  );
}

export function CommunityProfileView({ userId }: { userId: string }) {
  const me = useMe();
  const navigate = useNavigate();
  const [data, setData] = useState<ProfileData | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<ProfileTab>("posts");
  const [asVisitor, setAsVisitor] = useState(false);
  const [dialog, setDialog] = useState<"archive" | "status" | "event" | null>(null);
  const [viewer, setViewer] = useState<{ ids: string[]; startId: string } | null>(null);
  // Posts hidden earlier stay out; ones hidden now can still be undone.
  const hiddenBefore = useRef<string[] | null>(null);
  const { name, handle, avatar, verified, roleBadge, city } = me;

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const profile = await getPublicProfile(userId, { name, handle, avatar, verified, roleBadge, city });
        const posts = listPublicPosts();
        if (!active) return;
        hiddenBefore.current ??= posts.filter((post) => post.hidden).map((post) => post.id);
        setData({
          profile, members: listMembers(), posts, shorts: listPublicShorts(),
          highlights: profile ? listProfileHighlights(profile) : [],
          blocked: listBlockedProfiles().includes(userId),
          attending: isInterestedInEvent(),
        });
        setFailed(false);
      } catch (error) {
        console.error("No se pudo cargar el perfil.", error);
        if (active) setFailed(true);
      }
    };
    const reload = () => void load();
    reload();
    window.addEventListener(COMMUNITY_CHANGE_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      active = false;
      window.removeEventListener(COMMUNITY_CHANGE_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [userId, name, handle, avatar, verified, roleBadge, city]);

  const own = userId === ME_ID;
  const editable = own && !asVisitor;
  const tabs = TABS.filter((item) => !item.private || editable);
  const tab = tabs.some((item) => item.value === selected) ? selected : "posts";

  const members = data?.members ?? [];
  const profile = data?.profile;
  const member = members.find((item) => item.id === userId);
  const friendIds = new Set(members.filter((item) => item.relation === "friend").map((item) => item.id));
  const canSee = (item: { audience: string; authorId: string }) => {
    if (item.audience === "community") return true;
    if (asVisitor) return false;
    return item.authorId === ME_ID || friendIds.has(item.authorId);
  };
  const visiblePosts = (data?.posts ?? []).filter((post) => canSee(post) && !(post.hidden && hiddenBefore.current?.includes(post.id)));
  const visibleShorts = (data?.shorts ?? []).filter((short) => !short.hidden && canSee(short));
  const pinnedId = profile?.pinnedPostId;
  const posts = visiblePosts
    .filter((post) => post.authorId === userId)
    .sort((a, b) => Number(b.id === pinnedId) - Number(a.id === pinnedId));
  const hostsNextEvent = userId === "pawfinds" || (own && Boolean(data?.attending));
  const playdates = visiblePosts.filter((post) => !post.hidden && post.playdate && (post.authorId === userId || (own && post.playdate.joined)));
  const common = members.filter((item) => item.id !== userId && friendIds.has(item.id) && profile?.manadaIds.includes(item.id));
  const locked = own && asVisitor && profile?.visibility === "friends";
  const shorts = visibleShorts.filter((short) => short.authorId === userId);
  const media = posts.filter((post) => !post.hidden && post.mediaUrl && (post.mediaType === "image" || post.mediaType === "video"));
  const savedPosts = visiblePosts.filter((post) => post.saved);
  const savedShorts = visibleShorts.filter((short) => short.saved);

  const openShort = (list: CommunityShort[]) => (id: string) => setViewer({ ids: list.map((item) => item.id), startId: id });
  const viewerShorts = viewer ? viewer.ids.flatMap((id) => data?.shorts.find((short) => short.id === id && !short.hidden) ?? []) : [];

  const postList = (list: CommunityPost[]) =>
    list.map((post) =>
      post.hidden ? (
        <div key={post.id} className="pf-bento-panel flex items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Publicación ocultada
          <button type="button" onClick={() => attempt(() => setPostHidden(post.id, false))} className="font-bold text-violet-600 hover:underline dark:text-violet-300">Deshacer</button>
        </div>
      ) : (
        <div key={post.id} className="space-y-2">
          {post.id === pinnedId && post.authorId === userId ? (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-1 text-xs font-bold text-white"><Pin className="h-3.5 w-3.5" /> Fijada en el perfil</p>
          ) : null}
          <PostCard post={post} member={members.find((item) => item.id === post.authorId)} members={members} readOnly={own && asVisitor} onHashtag={() => void navigate({ to: "/community" })} />
        </div>
      ),
    );
  const shortGrid = (list: CommunityShort[]) => (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {list.map((short) => (
        <li key={short.id}>
          <ShortCard short={short} members={members} onOpen={openShort(list)} />
        </li>
      ))}
    </ul>
  );

  const metrics = profile
    ? [
        { label: "Publicaciones", value: posts.filter((post) => !post.hidden).length },
        { label: "Shorts", value: shorts.length },
        { label: "Manada", value: profile.manadaIds.length },
        { label: "Rescates", value: profile.rescues },
      ]
    : [];

  const eventList = hostsNextEvent || playdates.length ? (
    <ul className="grid gap-3 sm:grid-cols-2">
      {hostsNextEvent ? (
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => setDialog("event")} className="pf-card-floating block w-full overflow-hidden text-left">
            <Photo src={NEXT_EVENT.image} alt="" className="h-28 w-full" />
            <span className="block space-y-1 p-3">
              <span className="block text-sm font-bold text-slate-900 dark:text-white">{NEXT_EVENT.title}</span>
              <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><CalendarDays className="h-3.5 w-3.5 text-violet-500" /> {NEXT_EVENT.weekday} {NEXT_EVENT.day} · {NEXT_EVENT.place}</span>
              <span className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-300">{own ? "Confirmado" : "Organiza"}</span>
            </span>
          </button>
        </li>
      ) : null}
      {playdates.map((post) => (
        <li key={post.id}>
          <Link to="/community" search={{ post: post.id }} className="pf-card-floating block h-full space-y-1.5 p-4">
            <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white"><MapPin className="h-4 w-4 text-emerald-500" /> {post.playdate!.place}</span>
            <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><CalendarDays className="h-3.5 w-3.5 text-violet-500" /> {post.playdate!.dateLabel}</span>
            <span className="line-clamp-2 block text-xs text-slate-600 dark:text-slate-300">{post.text}</span>
            <span className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-300">{post.authorId === userId ? "Organiza" : "Confirmado"} · {post.playdate!.attendeesCount} asistentes</span>
          </Link>
        </li>
      ))}
    </ul>
  ) : <Empty>Todavía no hay eventos.</Empty>;

  return (
    <AppShell>
      <div className="pf-social mx-auto max-w-6xl space-y-5">
        <Link to="/community" className={secondaryButtonClass}>
          <ArrowLeft className="h-4 w-4" /> Volver a Comunidad
        </Link>

        {own && asVisitor ? (
          <div role="status" className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white dark:bg-violet-500/25">
            <Eye className="h-4 w-4" /> Viendo tu perfil como visitante ·
            <button type="button" onClick={() => setAsVisitor(false)} className="font-extrabold text-violet-300 hover:underline dark:text-violet-200">Salir</button>
          </div>
        ) : null}

        {failed ? (
          <p role="alert" className="pf-bento-panel p-6 text-sm font-semibold text-rose-600 dark:text-rose-300">No pudimos cargar este perfil.</p>
        ) : !data ? (
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
        ) : !profile ? (
          <Empty>Este perfil no existe en la Comunidad.</Empty>
        ) : data.blocked && !own ? (
          <div className="pf-bento-panel flex flex-col items-center gap-3 p-10 text-center">
            <Ban className="h-10 w-10 text-rose-400" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">Bloqueaste a {profile.displayName}.</p>
            <button type="button" onClick={() => attempt(() => setProfileBlocked({ id: userId, name: profile.displayName }, false), "Perfil desbloqueado")} className={secondaryButtonClass}>Desbloquear</button>
          </div>
        ) : locked ? (
          <div className="pf-bento-panel flex flex-col items-center gap-3 p-10 text-center">
            <Lock className="h-10 w-10 text-violet-400" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">Este perfil solo lo ve su Manada.</p>
          </div>
        ) : (
          <>
            <ProfileHeader
              profile={profile}
              own={own}
              editable={editable}
              metrics={metrics}
              common={common}
              onVisitor={() => setAsVisitor(true)}
              actions={own ? null : (
                <>
                  {member ? <ManadaButton member={member} /> : null}
                  <button type="button" onClick={() => notify("Los mensajes desde el perfil llegan pronto.")} className={secondaryButtonClass}>
                    <MessageCircle className="h-4 w-4" /> Mensaje
                  </button>
                </>
              )}
            />
            <ProfileHighlights highlights={data.highlights} members={members} viewer={{ name: me.name, avatar: me.avatar }} editable={editable} onArchive={() => setDialog("archive")} />

            <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <ProfileSidebar profile={profile} members={members} me={{ id: ME_ID, name: me.name, avatar: me.avatar }} editable={editable} onSeeAll={() => setSelected("manada")} />
              <div className="min-w-0 space-y-5">
            <div role="tablist" aria-label="Contenido del perfil" className="flex gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  onClick={() => setSelected(item.value)}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${tab === item.value ? "border-slate-900 bg-slate-900 text-white dark:border-violet-300/50 dark:bg-violet-500/25 dark:text-violet-100" : "border-slate-200/95 bg-white/90 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div role="tabpanel" className="space-y-5">
              {tab === "posts" ? (
                posts.length ? postList(posts) : <Empty>Todavía no hay publicaciones.</Empty>
              ) : tab === "media" ? (
                media.length ? (
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {media.flatMap((post) => {
                      if (post.mediaType === "video") {
                        return [{ key: post.id, postId: post.id, src: post.video?.thumbnailUrl ?? "", video: post.mediaUrl! }];
                      }
                      return (post.mediaUrls?.length ? post.mediaUrls : [post.mediaUrl!]).map((src) => ({ key: `${post.id}-${src}`, postId: post.id, src, video: "" }));
                    }).map((item) => (
                      <li key={item.key}>
                        <Link to="/community" search={{ post: item.postId }} aria-label={item.video ? "Ver video" : "Ver publicación"} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-slate-950">
                          {item.src ? (
                            <Photo src={item.src} alt="" className="h-full w-full transition duration-500 group-hover:scale-105 motion-reduce:transform-none" />
                          ) : (
                            <video src={`${item.video}#t=1`} muted playsInline preload="metadata" tabIndex={-1} className="h-full w-full object-cover" />
                          )}
                          <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-950/65 text-white">
                            {item.video ? <Play className="h-3.5 w-3.5 fill-current" /> : <Images className="h-3.5 w-3.5" />}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : <Empty>Todavía no hay fotos ni videos.</Empty>
              ) : tab === "shorts" ? (
                shorts.length ? shortGrid(shorts) : <Empty>Todavía no hay Shorts.</Empty>
              ) : tab === "manada" ? (
                profile.manadaIds.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {profile.manadaIds.map((id) => {
                      const person = id === ME_ID
                        ? { name: me.name, avatar: me.avatar, detail: "Tú" }
                        : members.filter((item) => item.id === id).map((item) => ({ name: item.name, avatar: item.avatar, detail: `${item.petName} · ${item.petBreed}` }))[0];
                      return person ? (
                        <li key={id}>
                          <Link to="/community/profile/$userId" params={{ userId: id }} className="pf-card-floating group flex items-center gap-3 p-3">
                            <span className={`inline-flex shrink-0 ${AVATAR_FLOAT}`}><Avatar src={person.avatar} name={person.name} className="h-11 w-11" /></span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold text-slate-900 group-hover:text-violet-600 group-hover:underline dark:text-white dark:group-hover:text-violet-300">{person.name}</span>
                              <span className="block truncate text-xs text-slate-400">{person.detail}</span>
                            </span>
                          </Link>
                        </li>
                      ) : null;
                    })}
                  </ul>
                ) : <Empty>La Manada todavía está vacía.</Empty>
              ) : tab === "events" ? (
                eventList
              ) : tab === "creator" ? (
                <CreatorPanel visibility={profile.visibility} onArchive={() => setDialog("archive")} onStatus={() => setDialog("status")} onVisitor={() => { setAsVisitor(true); window.scrollTo({ top: 0 }); }} />
              ) : savedPosts.length || savedShorts.length ? (
                <>
                  {savedShorts.length ? shortGrid(savedShorts) : null}
                  {postList(savedPosts)}
                </>
              ) : <Empty>Aún no has guardado nada.</Empty>}
            </div>
              </div>
            </div>
          </>
        )}
      </div>

      {dialog === "archive" && editable ? <StoryArchiveModal viewer={{ name: me.name, avatar: me.avatar }} onClose={() => setDialog(null)} /> : null}
      {dialog === "status" && editable && profile ? <StatusModal current={profile.liveStatus} onClose={() => setDialog(null)} /> : null}
      {dialog === "event" ? <EventPreviewModal onClose={() => { setDialog(null); setData((current) => current && { ...current, attending: isInterestedInEvent() }); }} /> : null}
      {viewer && viewerShorts.length ? <ShortsViewerModal shorts={viewerShorts} members={members} startId={viewer.startId} onClose={() => setViewer(null)} /> : null}
      <MiniPlayerHost />
      <NoticeHost />
    </AppShell>
  );
}
