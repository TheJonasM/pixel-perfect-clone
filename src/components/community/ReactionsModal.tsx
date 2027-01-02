import { useState } from "react";
import { Heart } from "lucide-react";
import { listReactors } from "@/services/communityService";
import type { CommunityMember, CommunityPost, ReactionType } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import {
  AvatarHover, BRAND_GRADIENT, MessageButton, NAME_LINK, profileFor, ProfileHover, ProfileNavigateContext, REACTION_TYPES, ReactionBadge, REACTIONS, RelationButton, useMe,
} from "./shared";

export function ReactionsModal({ post, members, onClose }: { post: CommunityPost; members: CommunityMember[]; onClose: () => void }) {
  const me = useMe();
  const [tab, setTab] = useState<ReactionType | "all">("all");
  const count = (value: ReactionType | "all") =>
    value === "all" ? REACTION_TYPES.reduce((sum, type) => sum + post.reactions[type], 0) : post.reactions[value];

  const rows = [
    ...(post.userReaction ? [{ key: "me", name: me.name, avatar: me.avatar, pet: "Tú", type: post.userReaction, member: undefined }] : []),
    ...listReactors(post, members).map(({ member, type }) => ({
      key: member.id, name: member.name, avatar: member.avatar, pet: `${member.petName} · ${member.petBreed}`, type, member,
    })),
  ].filter((row) => tab === "all" || row.type === tab);
  const rest = count(tab) - rows.length;

  return (
    <ProfileNavigateContext.Provider value={onClose}>
    <CommunityModal
      title="Reacciones"
      description={`${count("all")} reacciones a la publicación de ${post.authorName}`}
      scrollKey={tab}
      onBack={tab === "all" ? undefined : () => setTab("all")}
      onClose={onClose}
      subheader={
        <div role="group" aria-label="Filtrar por reacción" className="pf-thin-scroll flex gap-1.5 overflow-x-auto pb-1">
          {(["all", ...REACTION_TYPES] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${tab === value
                ? `text-white ${BRAND_GRADIENT}`
                : "border border-slate-200/90 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}
            >
              {value === "all" ? "Todas" : <><ReactionBadge type={value} className="h-4 w-4" /> {REACTIONS[value].label}</>}
              <span className="opacity-70">{count(value)}</span>
            </button>
          ))}
        </div>
      }
      footer={<button type="button" onClick={onClose} className={`rounded-full px-5 py-2 text-xs font-bold text-white transition active:scale-95 ${BRAND_GRADIENT}`}>Listo</button>}
    >
      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/70 p-2.5 transition hover:border-violet-300 dark:border-white/10">
              <span className="relative shrink-0">
                <AvatarHover profile={{ ...profileFor(row.name, row.avatar, members, me), avatar: row.avatar }} size="h-11 w-11" />
                <ReactionBadge type={row.type} className="pointer-events-none absolute -bottom-1 -right-1 h-5 w-5 ring-2 ring-white dark:ring-slate-900" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  <ProfileHover profile={profileFor(row.name, row.avatar, members, me)} className={NAME_LINK}>{row.name}</ProfileHover>
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{row.pet}</p>
                <span className="sr-only">Reaccionó con {REACTIONS[row.type].label}</span>
              </div>
              {row.member ? (
                <div className="flex flex-wrap gap-1.5">
                  <RelationButton member={row.member} />
                  <MessageButton friendId={row.member.id} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex flex-col items-center gap-2 py-8 text-center text-xs text-slate-400">
          <Heart className="h-7 w-7" /> {rest > 0 ? "No hay perfiles conocidos en este grupo." : "Todavía no hay reacciones de este tipo."}
        </p>
      )}
      {rest > 0 ? <p className="mt-3 text-center text-xs font-semibold text-slate-400">y {rest} {rest === 1 ? "persona más" : "personas más"}</p> : null}
    </CommunityModal>
    </ProfileNavigateContext.Provider>
  );
}
