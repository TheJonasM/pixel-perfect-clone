import { useEffect, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Check, ChevronDown, Compass, Copy, Footprints, PartyPopper, QrCode, Search, ShieldCheck, Star, UserPlus, Users, X } from "lucide-react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { sendWalkInvite, setRelation, toggleTrustCircle } from "@/services/communityService";
import type { CommunityMember } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import { attempt, Avatar, AvatarHover, copyLink, MessageButton, NAME_LINK, profileFor, ProfileHover, ProfileNavigateContext, RelationButton, useMe } from "./shared";

export type ManadaTab = "friends" | "requests" | "discover" | "qr";

const TABS = [
  { value: "friends", label: "Mis amigos", icon: Users },
  { value: "requests", label: "Solicitudes", icon: UserPlus },
  { value: "discover", label: "Descubrir", icon: Compass },
  { value: "qr", label: "Mi QR", icon: QrCode },
] as const;

const ACCEPTED_MS = 1800;

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">{children}</p>;
}

function Person({ member, highlight = false, children }: { member: CommunityMember; highlight?: boolean; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const profile = profileFor(member.name, member.avatar, [member], useMe());
  return (
    <li className={`rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 ${highlight ? "pf-accepted border-emerald-400 bg-emerald-50/80 dark:bg-emerald-400/10" : "border-slate-200/80 hover:border-violet-300 dark:border-white/10 dark:hover:border-violet-300/40"}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
          <AvatarHover profile={profile} size="h-11 w-11" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              <ProfileHover profile={profile} className={NAME_LINK}>{member.name}</ProfileHover>
            </p>
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex max-w-full items-center gap-1 text-left text-xs text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300">
              <span className="truncate">{member.petName} · {member.neighborhood}</span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
      {expanded ? (
        <div className="pf-rise mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.04]">
          <Avatar src={member.petAvatar} name={member.petName} className="h-14 w-14" />
          <div className="min-w-0 text-xs text-slate-600 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white">{member.petName} · {member.petBreed}</p>
            <p>{member.petTemperament}</p>
            <p>{member.neighborhood} · Frecuenta {member.park}</p>
            <p className="text-slate-400">{member.mutualFriends} {member.mutualFriends === 1 ? "amigo" : "amigos"} en común</p>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function MyQr({ url }: { url: string }) {
  const me = useMe();
  const [dataUrl, setDataUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 2, width: 512, color: { dark: "#0F172A", light: "#FFFFFF" } })
      .then((result) => { if (active) setDataUrl(result); })
      .catch((error: unknown) => {
        console.error("No se pudo generar el código QR.", error);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [url]);

  return (
    <div className="flex flex-col items-center gap-3 py-2 text-center">
      {failed ? (
        <p role="alert" className="text-sm text-rose-600">No se pudo generar tu código QR. Copia el enlace de invitación.</p>
      ) : dataUrl ? (
        <img src={dataUrl} alt="Código QR de invitación a tu Manada" className="h-56 w-56 rounded-3xl border border-slate-200 bg-white p-2 dark:border-white/10" />
      ) : (
        <div className="h-56 w-56 animate-pulse rounded-3xl bg-muted" />
      )}
      <p className="text-base font-bold text-slate-900 dark:text-white">{me.name}</p>
      <p className="-mt-2 text-xs text-slate-400">@{me.handle}</p>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">Muéstralo en el parque para que tus vecinos se sumen a tu Manada.</p>
    </div>
  );
}

export function ManadaModal({ members, initialTab = "friends", onClose }: { members: CommunityMember[]; initialTab?: ManadaTab; onClose: () => void }) {
  const me = useMe();
  const [tab, setTab] = useState<ManadaTab>(initialTab);
  const [query, setQuery] = useState("");
  const [accepted, setAccepted] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const later = (action: () => void, delay: number) => timers.current.push(window.setTimeout(action, delay));
  const needle = normalize(query.trim());
  const friends = members.filter((member) => member.relation === "friend");
  const visibleFriends = friends.filter((member) => normalize(`${member.name} ${member.petName} ${member.neighborhood}`).includes(needle));
  const requests = members.filter((member) => member.relation === "pending_incoming");
  // Just-accepted people stay listed for a moment to show the confirmation.
  const requestRows = members.filter((member) => member.relation === "pending_incoming" || accepted.includes(member.id));
  const discover = members.filter((member) => member.relation === "suggested" || member.relation === "pending_outgoing");
  const inviteUrl = `${window.location.origin}/community?invite=${encodeURIComponent(me.handle)}`;

  const accept = (id: string) => {
    if (!attempt(() => setRelation(id, "friend"))) return;
    setAccepted((current) => [...current, id]);
    later(() => setAccepted((current) => current.filter((item) => item !== id)), ACCEPTED_MS);
  };
  const copyInvite = async () => {
    if (!(await copyLink(inviteUrl))) return;
    setCopied(true);
    later(() => setCopied(false), ACCEPTED_MS);
  };

  return (
    <ProfileNavigateContext.Provider value={onClose}>
    <CommunityModal
      title="Tu Manada"
      description="Tus vecinos de confianza y sus peludos"
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><Users className="h-5 w-5" /></span>}
      scrollKey={tab}
      onBack={tab !== initialTab ? () => setTab(initialTab) : undefined}
      onClose={onClose}
      subheader={
        <div role="tablist" className="grid grid-cols-4 gap-1">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={`relative flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-bold transition sm:flex-row sm:justify-center sm:text-xs ${tab === item.value ? "bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-100" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"}`}
            >
              <item.icon className="h-4 w-4" /> {item.label}
              {item.value === "requests" && requests.length ? (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] text-white sm:static">{requests.length}</span>
              ) : null}
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cerrar</button>
          {tab === "qr" ? (
            <button type="button" onClick={() => void copyInvite()} className={primaryButtonClass}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span aria-live="polite">{copied ? "Enlace copiado" : "Copiar enlace de invitación"}</span>
            </button>
          ) : null}
        </>
      }
    >
      <div role="tabpanel" className="min-h-72 space-y-3">
        {tab === "friends" ? (
          <>
            <p className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Tu Círculo de Confianza recibe la alerta con prioridad cuando activas el Modo Rescate.
            </p>
            <label className="flex items-center gap-2 rounded-full border border-slate-200/95 px-4 py-2 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/25 dark:border-white/10">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar amigos" placeholder="Buscar por nombre, mascota o barrio…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
            </label>
            {visibleFriends.length ? (
              <ul className="space-y-2">
                {visibleFriends.map((member) => (
                  <Person key={member.id} member={member}>
                    <button
                      type="button"
                      aria-pressed={member.isTrustCircle}
                      onClick={() => attempt(() => toggleTrustCircle(member.id))}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition hover:-translate-y-0.5 ${member.isTrustCircle ? "border-emerald-500 bg-emerald-600 text-white" : "border-slate-200 text-slate-500 hover:border-emerald-400 hover:text-emerald-600 dark:border-white/10 dark:text-slate-400"}`}
                    >
                      <Star className={`h-3.5 w-3.5 ${member.isTrustCircle ? "fill-current" : ""}`} />
                      {member.isTrustCircle ? "En tu Círculo" : "Círculo de Confianza"}
                    </button>
                    <MessageButton friendId={member.id} />
                  </Person>
                ))}
              </ul>
            ) : (
              <Empty>{friends.length ? "No encontramos amigos con esa búsqueda." : "Aún no tienes amigos conectados. Explora Descubrir."}</Empty>
            )}
          </>
        ) : null}

        {tab === "requests" ? (
          requestRows.length ? (
            <ul className="space-y-2">
              {requestRows.map((member) => (
                <Person key={member.id} member={member} highlight={accepted.includes(member.id)}>
                  {accepted.includes(member.id) ? (
                    <span role="status" className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">
                      <PartyPopper className="h-3.5 w-3.5" /> ¡Ahora son amigos!
                    </span>
                  ) : (
                    <>
                      <button type="button" onClick={() => accept(member.id)} className={`${primaryButtonClass} px-3.5! py-1.5! text-xs!`}>
                        <Check className="h-3.5 w-3.5" /> Aceptar
                      </button>
                      <button type="button" onClick={() => attempt(() => setRelation(member.id, "suggested"))} className={`${secondaryButtonClass} px-3! py-1.5! text-xs!`}>
                        <X className="h-3.5 w-3.5" /> Ignorar
                      </button>
                    </>
                  )}
                </Person>
              ))}
            </ul>
          ) : <Empty>No tienes solicitudes pendientes.</Empty>
        ) : null}

        {tab === "discover" ? (
          discover.length ? (
            <ul className="grid gap-3 p-1 sm:grid-cols-2">
              {discover.map((member) => (
                <li key={member.id} className="pf-card-floating flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md motion-reduce:hover:translate-y-0">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar src={member.petAvatar} name={member.petName} className="h-14 w-14" />
                      <span className="absolute -bottom-1 -right-2 inline-flex">
                        <AvatarHover profile={profileFor(member.name, member.avatar, members, me)} size="h-7 w-7" ringed />
                      </span>
                    </div>
                    <div className="min-w-0 pl-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{member.petName} · {member.petBreed}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        <ProfileHover profile={profileFor(member.name, member.avatar, members, me)} className={NAME_LINK}>{member.name}</ProfileHover> · {member.neighborhood}
                      </p>
                    </div>
                  </div>
                  <ul className="flex-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <li>{member.petTemperament}</li>
                    <li>Frecuenta: {member.park}</li>
                    <li className="text-slate-400">{member.mutualFriends} {member.mutualFriends === 1 ? "amigo" : "amigos"} en común</li>
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <RelationButton member={member} quiet />
                    <button
                      type="button"
                      disabled={member.walkInviteSent}
                      onClick={() => attempt(() => sendWalkInvite(member.id))}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-600 disabled:cursor-default disabled:opacity-60 dark:border-white/10 dark:text-slate-300"
                    >
                      {member.walkInviteSent ? <Check className="h-3.5 w-3.5" /> : <Footprints className="h-3.5 w-3.5" />}
                      {member.walkInviteSent ? "Invitación enviada" : "Invitar a paseo"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty>Ya conectaste con todos los vecinos sugeridos.</Empty>
        ) : null}

        {tab === "qr" ? <MyQr url={inviteUrl} /> : null}
      </div>
    </CommunityModal>
    </ProfileNavigateContext.Provider>
  );
}
