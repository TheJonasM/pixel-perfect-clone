import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Award, Clock, MapPin, MessageCircle, Phone, Quote, ShieldCheck, Star } from "lucide-react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { isMemberOnline } from "@/services/communityService";
import { ORGANIZATIONS } from "@/services/organizationsService";
import type { BusinessInfo, CommunityMember, ProfileMedal, PublicCommunityProfile } from "@/types/community";
import { Avatar, AVATAR_FLOAT, AvatarHover, BRAND_GRADIENT, NAME_LINK, Photo, profileFor, ProfileHover, useMe } from "./shared";

const MEDALS: Record<ProfileMedal, { icon: typeof Award; tone: string }> = {
  "Guardián del Barrio": { icon: ShieldCheck, tone: "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200" },
  Rescatista: { icon: Award, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200" },
  "Aliado Verificado": { icon: Star, tone: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200" },
};

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="pf-bento-panel space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function BusinessCard({ organizationId, business }: { organizationId: string; business: BusinessInfo }) {
  const organization = ORGANIZATIONS.find((item) => item.id === organizationId);
  if (!organization) return null;
  return (
    <Panel title="Negocio aliado">
      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
        <span className="flex" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((step) => <Star key={step} className={`h-4 w-4 ${step <= Math.round(organization.rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />)}
        </span>
        {organization.rating} <span className="text-xs font-semibold text-slate-400">({organization.reviewsCount} reseñas)</span>
      </p>
      <p className="flex gap-2 text-xs text-slate-600 dark:text-slate-300"><MapPin className="h-4 w-4 shrink-0 text-rose-500" /> {business.address}</p>
      <p className="flex gap-2 text-xs text-slate-600 dark:text-slate-300"><Clock className="h-4 w-4 shrink-0 text-violet-500" /> {business.hoursText}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`tel:${business.phone.replace(/\s/g, "")}`} className={secondaryButtonClass}><Phone className="h-4 w-4" /> Llamar</a>
        <a href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={secondaryButtonClass}><MessageCircle className="h-4 w-4" /> WhatsApp</a>
      </div>
      <Link to="/organizations" className={`${primaryButtonClass} w-full justify-center`}>Ir al negocio en Organizaciones <ArrowRight className="h-4 w-4" /></Link>
    </Panel>
  );
}

export function ProfileSidebar({ profile, members, me, editable, onSeeAll }: {
  profile: PublicCommunityProfile;
  members: CommunityMember[];
  me: { id: string; name: string; avatar: string };
  editable: boolean;
  onSeeAll: () => void;
}) {
  const viewer = useMe();
  const friends = profile.manadaIds.flatMap((id) => {
    if (id === me.id) return [me];
    const member = members.find((item) => item.id === id);
    return member ? [{ id, name: member.name, avatar: member.avatar }] : [];
  });

  return (
    <aside className="min-w-0 space-y-5">
      {profile.business && profile.organizationId ? <BusinessCard organizationId={profile.organizationId} business={profile.business} /> : null}

      <Panel title="Huella Comunitaria">
        <p className="flex items-baseline gap-2">
          <span className={`rounded-2xl px-3 py-1 text-2xl font-extrabold text-white ${BRAND_GRADIENT}`}>{profile.rescues}</span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">rescates apoyados</span>
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {profile.medals.map((medal) => {
            const { icon: Icon, tone } = MEDALS[medal];
            return <li key={medal} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${tone}`}><Icon aria-hidden="true" className="h-3.5 w-3.5" /> {medal}</li>;
          })}
        </ul>
      </Panel>

      {friends.length ? (
        <Panel title="Amigos · Manada" action={<button type="button" onClick={onSeeAll} className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-300">Ver todo</button>}>
          <ul className="grid grid-cols-3 gap-3">
            {friends.slice(0, 6).map((friend) => {
              const online = isMemberOnline(friend.id);
              return (
                <li key={friend.id}>
                  <Link to="/community/profile/$userId" params={{ userId: friend.id }} className="group flex flex-col items-center gap-1 text-center">
                    <span className={`relative inline-flex ${AVATAR_FLOAT}`}>
                      <Avatar src={friend.avatar} name={friend.name} className="h-12 w-12" />
                      {online ? <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900"><span className="sr-only">Conectado</span></span> : null}
                    </span>
                    <span className="w-full truncate text-[11px] font-semibold text-slate-600 group-hover:text-violet-600 group-hover:underline dark:text-slate-300 dark:group-hover:text-violet-300">{friend.name.split(" ")[0]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {profile.pets.length ? (
        <Panel title="Vitrina de Mascotas">
          <ul className="space-y-2">
            {profile.pets.map((pet) => {
              const card = (
                <>
                  <Photo src={pet.photoUrl} alt="" className="h-12 w-12 shrink-0 rounded-2xl" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">{pet.name}</span>
                    <span className="block truncate text-xs text-slate-400">{pet.breed}</span>
                  </span>
                </>
              );
              const cardClass = "pf-card-floating flex items-center gap-3 p-2.5";
              return (
                <li key={pet.id ?? pet.name}>
                  {editable && pet.id ? (
                    <Link to="/pets/$id" params={{ id: pet.id }} className={cardClass}>{card}</Link>
                  ) : pet.pawfindsId ? (
                    <Link to="/pet/$pawfindsId" params={{ pawfindsId: pet.pawfindsId }} className={cardClass}>{card}</Link>
                  ) : <div className={cardClass}>{card}</div>}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {profile.testimonials.length ? (
        <Panel title="Recomendaciones de la Manada">
          <ul className="space-y-3">
            {profile.testimonials.map((item) => (
              <li key={item.id} className="rounded-2xl border border-slate-200/80 p-3 dark:border-white/10">
                <p className="flex gap-1.5 text-xs text-slate-700 dark:text-slate-200"><Quote aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-violet-400" /> {item.text}</p>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <AvatarHover profile={profileFor(item.authorName, item.authorAvatar, members, viewer)} size="h-6 w-6" />
                  <ProfileHover profile={profileFor(item.authorName, item.authorAvatar, members, viewer)} className={NAME_LINK}>{item.authorName}</ProfileHover>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-label="Verificada" />
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </aside>
  );
}
