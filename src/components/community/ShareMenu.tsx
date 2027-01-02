import { useState } from "react";
import { BookOpen, Check, Link2, Repeat2, Search } from "lucide-react";
import { secondaryButtonClass } from "@/components/pets/ui";
import { addShare,createPost, createStory, ME_ID } from "@/services/communityService";
import type { CommunityMember, CommunityPost } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon } from "./icons";
import { attempt, Avatar, copyLink, notify, useMe } from "./shared";

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const optionClass = "flex items-center gap-2 rounded-2xl border border-slate-200/90 px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:-translate-y-0.5 hover:border-violet-300 disabled:cursor-default disabled:opacity-60 disabled:hover:translate-y-0 motion-reduce:hover:translate-y-0 dark:border-white/10 dark:text-slate-200";
const headingClass = "text-xs font-extrabold uppercase tracking-wide text-slate-400";

export type ShareTarget = Pick<CommunityPost, "id" | "authorName" | "authorAvatar" | "text" | "audience" | "mediaType" | "mediaUrl" | "sharedPost" | "location" | "video">;

export function ShareMenu({ post, members, onClose, isShort = false, onShare = () => addShare(post.id) }: {
  post: ShareTarget;
  members: CommunityMember[];
  onClose: () => void;
  isShort?: boolean;
  /** Counts the share on the original content. */
  onShare?: () => void;
}) {
  const me = useMe();
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [inStory, setInStory] = useState(false);

  const url = `${window.location.origin}/community?${isShort ? "short" : "post"}=${encodeURIComponent(post.id)}`;
  const message = `Mira ${isShort ? "este Short" : "esta publicación"} de ${post.authorName} en PawFinds`;
  const friends = members.filter((member) => member.relation === "friend");
  const needle = normalize(query.trim());
  const visible = friends.filter((member) => normalize(`${member.name} ${member.petName}`).includes(needle));
  const image = post.mediaType === "image" ? post.mediaUrl : post.video?.thumbnailUrl || undefined;

  const send = (member: CommunityMember) => {
    if (attempt(onShare)) setSent((current) => [...current, member.id]);
  };
  const repost = () => {
    const done = attempt(() => {
      // Reposting a repost keeps quoting the original publication.
      const original = post.sharedPost ?? {
        id: post.id,
        authorName: post.authorName,
        authorAvatar: post.authorAvatar,
        text: post.text,
        ...(image ? { image } : {}),
        ...(isShort ? { isShort } : {}),
      };
      createPost({
        authorId: ME_ID,
        authorName: me.name,
        authorHandle: me.handle,
        authorAvatar: me.avatar,
        authorBadge: me.roleBadge ?? "Tutor",
        audience: post.audience,
        category: "general",
        text: "",
        mediaType: "none",
        sharedPost: original,
        ...(me.city ? { location: me.city } : { location: "La Ceja" }),
      });
      onShare();
    }, "Republicado en Comunidad");
    if (done) setReposted(true);
  };
  const toStory = () => {
    const done = attempt(() => {
      const excerpt = post.text.length > 120 ? `${post.text.slice(0, 117)}…` : post.text;
      createStory({
        authorId: ME_ID,
        authorName: me.name,
        authorAvatar: me.avatar,
        audience: post.audience,
        kind: "moment",
        image: image ?? "",
        caption: `De ${post.authorName}${excerpt ? `: ${excerpt}` : ""}`,
        location: post.location ?? "",
      });
      onShare();
    }, "Agregada a tu Historia");
    if (done) setInStory(true);
  };
  const open = (target: string) => {
    window.open(target, "_blank", "noopener,noreferrer");
    attempt(onShare);
  };
  const copy = async () => {
    if (await copyLink(url)) setCopied(true);
  };
  const instagram = async () => {
    // Instagram has no web share address, so the link is copied to be pasted there.
    if (!(await copyLink(url))) return;
    setCopied(true);
    notify("Enlace copiado: pégalo en tu historia o mensaje de Instagram");
    open("https://www.instagram.com/");
  };

  const networks = [
    { label: "WhatsApp", icon: WhatsAppIcon, color: "", run: () => open(`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`) },
    { label: "Instagram", icon: InstagramIcon, color: "", run: () => void instagram() },
    { label: "Facebook", icon: FacebookIcon, color: "", run: () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`) },
    { label: "X", icon: XIcon, color: "text-black dark:text-white", run: () => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}`) },
  ];

  return (
    <CommunityModal
      title="Compartir"
      description={`${isShort ? "Short" : "Publicación"} de ${post.authorName}`}
      onClose={onClose}
      footer={<button type="button" onClick={onClose} className={secondaryButtonClass}>Listo</button>}
    >
      <div className="space-y-5">
        <section className="space-y-2">
          <h3 className={headingClass}>Enviar a Tu Manada</h3>
          <label className="flex items-center gap-2 rounded-full border border-slate-200/95 px-4 py-2 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/25 dark:border-white/10">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar en Tu Manada" placeholder="Buscar amigo o mascota…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </label>
          {visible.length ? (
            <ul className="pf-thin-scroll max-h-44 space-y-1 overflow-y-auto">
              {visible.map((member) => {
                const done = sent.includes(member.id);
                return (
                  <li key={member.id} className="flex items-center gap-2.5 rounded-2xl p-1.5 transition hover:bg-slate-100/80 dark:hover:bg-white/[0.05]">
                    <Avatar src={member.avatar} name={member.name} className="h-9 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-900 dark:text-white">{member.name}</span>
                      <span className="block truncate text-[11px] text-slate-400">{member.petName}</span>
                    </span>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() => send(member)}
                      className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${done ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-slate-900 text-white hover:-translate-y-0.5 dark:bg-violet-500"}`}
                    >
                      {done ? <><Check className="h-3.5 w-3.5" /> Enviado</> : "Enviar"}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">{friends.length ? "No encontramos a nadie con ese nombre." : "Aún no tienes amigos en Tu Manada."}</p>
          )}
        </section>

        <section className="space-y-2">
          <h3 className={headingClass}>Compartir en PawFinds</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={reposted} onClick={repost} className={optionClass}>
              {reposted ? <Check className="h-4 w-4 text-emerald-500" /> : <Repeat2 className="h-4 w-4 text-violet-500" />}
              {reposted ? "Republicado" : "Republicar en Comunidad"}
            </button>
            <button type="button" disabled={inStory} onClick={toStory} className={optionClass}>
              {inStory ? <Check className="h-4 w-4 text-emerald-500" /> : <BookOpen className="h-4 w-4 text-rose-500" />}
              {inStory ? "En tu Historia" : "Llevar a mi Historia"}
            </button>
          </div>
        </section>

        <section className="space-y-2">
          <h3 className={headingClass}>Otras redes y enlace</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {networks.map((network) => (
              <button key={network.label} type="button" onClick={network.run} className={optionClass}>
                <network.icon className={`h-4 w-4 ${network.color}`} /> {network.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void copy()} className={`${optionClass} w-full justify-center`}>
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4 text-violet-500" />}
            <span aria-live="polite">{copied ? "Enlace copiado" : "Copiar enlace"}</span>
          </button>
        </section>
      </div>
    </CommunityModal>
  );
}
