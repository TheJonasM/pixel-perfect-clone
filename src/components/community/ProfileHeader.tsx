import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import QRCode from "qrcode";
import {
  Ban, Camera, ChevronLeft, Eye, Flag, Globe, Link2, MapPin, MoreHorizontal, Music2, Pencil, Plus, QrCode, Radio, Store,
  Upload, Users, VolumeX, X,
} from "lucide-react";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import {
  LIVE_STATUS_PRESETS, MAX_PROFILE_LINKS, muteAuthor, PROFILE_COVERS, reportProfile, saveBusinessInfo, savePublicProfileEdits,
  setProfileBlocked,
} from "@/services/communityService";
import type { AvatarRing, BusinessInfo, CommunityMember, ProfileLink, ProfileLinkKind, PublicCommunityProfile } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import { InstagramIcon, WhatsAppIcon } from "./icons";
import { attempt, Avatar, AvatarHover, BRAND_GRADIENT, copyLink, notify, Photo, profileFor, readMedia, RoleBadge, useDismiss, useMe, VerifiedSeal } from "./shared";

const REPORT_REASONS = ["Perfil falso", "Spam o publicidad", "Maltrato animal", "Venta de animales", "Lenguaje ofensivo"];

const profileUrl = (userId: string) => `${window.location.origin}/community/profile/${encodeURIComponent(userId)}`;

const AVATAR_RINGS: { value: AvatarRing; label: string; tone: string }[] = [
  { value: "classic", label: "Clásico", tone: "bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10" },
  { value: "pawfinds", label: "Degradado PawFinds", tone: BRAND_GRADIENT },
  { value: "emerald", label: "Guardián Esmeralda", tone: "bg-gradient-to-br from-emerald-300 to-emerald-600" },
  { value: "sunset", label: "Atardecer Coral", tone: "bg-gradient-to-br from-amber-300 via-orange-500 to-rose-500" },
];

const LINK_KINDS: Record<ProfileLinkKind, { label: string; placeholder: string }> = {
  instagram: { label: "Instagram", placeholder: "@tu_usuario" },
  tiktok: { label: "TikTok", placeholder: "@tu_usuario" },
  web: { label: "Web", placeholder: "misitio.com" },
  whatsapp: { label: "WhatsApp", placeholder: "300 123 4567" },
};

function LinkIcon({ kind }: { kind: ProfileLinkKind }) {
  if (kind === "instagram") return <InstagramIcon />;
  if (kind === "whatsapp") return <WhatsAppIcon />;
  return kind === "tiktok" ? <Music2 className="h-4 w-4 text-rose-500" /> : <Globe className="h-4 w-4 text-violet-500" />;
}

function linkText({ kind, url }: ProfileLink) {
  if (kind === "whatsapp") return LINK_KINDS.whatsapp.label;
  const { hostname, pathname } = new URL(url);
  const handle = pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "");
  if (kind === "web") return hostname.replace(/^www\./, "");
  return handle ? `@${handle}` : LINK_KINDS[kind].label;
}

const modalIcon = (Icon: typeof Camera) => (
  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white ${BRAND_GRADIENT}`}><Icon className="h-5 w-5" /></span>
);

const PHOTO_COPY = {
  avatarUrl: { title: "Foto de perfil de Comunidad", presets: ["/favicon.svg", ...PROFILE_COVERS], shape: "h-28 w-28 rounded-full", done: "Foto de Comunidad actualizada" },
  coverUrl: { title: "Foto de portada", presets: PROFILE_COVERS, shape: "h-32 w-full rounded-2xl", done: "Portada actualizada" },
};

function PhotoPickerModal({ field, current, currentPositionY, onClose }: {
  field: keyof typeof PHOTO_COPY;
  current: string;
  currentPositionY: number;
  onClose: () => void;
}) {
  const copy = PHOTO_COPY[field];
  const [url, setUrl] = useState(current);
  const [positionY, setPositionY] = useState(currentPositionY);
  const cover = field === "coverUrl";
  const unchanged = url === current && (!cover || positionY === currentPositionY);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const media = await readMedia(file);
      if (media.type === "video") throw new Error("Aquí solo se admiten fotos.");
      setUrl(media.url);
    } catch (error) {
      console.error("No se pudo leer la foto.", error);
      notify(error instanceof Error ? error.message : "No se pudo leer el archivo.", "error");
    }
  };
  const save = () => {
    if (attempt(() => savePublicProfileEdits({ [field]: url, ...(cover ? { coverPositionY: positionY } : {}) }), copy.done)) onClose();
  };

  return (
    <CommunityModal
      title={copy.title}
      description="Solo cambia tu perfil social; tu cuenta privada queda igual"
      icon={modalIcon(Camera)}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="button" onClick={save} disabled={unchanged} className={primaryButtonClass}>Guardar foto</button>
        </>
      }
    >
      <div className="space-y-4">
        {cover ? (
          <div className="space-y-2">
            <Photo src={url} alt="Vista previa de la portada" className="aspect-[18/5] w-full rounded-2xl" style={{ objectPosition: `50% ${positionY}%` }} />
            <label className={labelClass} htmlFor="cover-position">Encuadre vertical · {positionY}%</label>
            <input id="cover-position" type="range" min={0} max={100} value={positionY} onChange={(event) => setPositionY(Number(event.target.value))} className="w-full cursor-pointer accent-violet-500" />
          </div>
        ) : <div className="flex justify-center"><Photo src={url} alt="Foto elegida" className={copy.shape} /></div>}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {copy.presets.map((preset, index) => (
            <button key={preset} type="button" aria-label={`Opción ${index + 1}`} aria-pressed={url === preset} onClick={() => setUrl(preset)} className={`h-14 w-14 overflow-hidden rounded-2xl ring-2 ${url === preset ? "ring-violet-500" : "ring-transparent"}`}>
              <Photo src={preset} alt="" className="h-full w-full" />
            </button>
          ))}
          <label className={`${secondaryButtonClass} cursor-pointer focus-within:ring-2 focus-within:ring-violet-500/40`}>
            <Upload className="h-4 w-4 text-violet-500" /> Subir foto
            <input type="file" accept="image/*" onChange={(event) => void upload(event)} className="sr-only" />
          </label>
        </div>
      </div>
    </CommunityModal>
  );
}

export function StatusModal({ current, onClose }: { current: string; onClose: () => void }) {
  const [status, setStatus] = useState(current);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (attempt(() => savePublicProfileEdits({ liveStatus: status.trim() }), "Estado actualizado")) onClose();
  };
  return (
    <CommunityModal
      title="Estado pet-friendly"
      description="Cuéntale al barrio en qué andas"
      icon={modalIcon(Radio)}
      onClose={onClose}
      footer={<button type="submit" form="community-live-status" className={primaryButtonClass}>Guardar estado</button>}
    >
      <form id="community-live-status" onSubmit={submit} className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {LIVE_STATUS_PRESETS.map((preset) => (
            <button key={preset} type="button" aria-pressed={status === preset} onClick={() => setStatus(preset)} className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${status === preset ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-100" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}>
              {preset}
            </button>
          ))}
        </div>
        <div>
          <label className={labelClass} htmlFor="live-status">O escribe el tuyo (vacío para ocultarlo)</label>
          <input id="live-status" maxLength={60} value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass} />
        </div>
      </form>
    </CommunityModal>
  );
}

function DetailsModal({ profile, onClose }: { profile: PublicCommunityProfile; onClose: () => void }) {
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [ring, setRing] = useState(profile.avatarRing);
  const [links, setLinks] = useState(profile.links);
  const editLink = (index: number, change: Partial<ProfileLink>) => setLinks((list) => list.map((item, position) => (position === index ? { ...item, ...change } : item)));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (attempt(() => savePublicProfileEdits({ bio: bio.trim(), city: city.trim(), avatarRing: ring, links: links.filter((link) => link.url.trim()) }), "Perfil público actualizado")) onClose();
  };
  return (
    <CommunityModal
      title="Editar perfil público"
      description="Es lo que ven otras personas en Comunidad"
      icon={modalIcon(Pencil)}
      closeOnBackdrop={false}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form="community-public-profile" className={primaryButtonClass}>Guardar cambios</button>
        </>
      }
    >
      <form id="community-public-profile" onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass} htmlFor="public-city">Ciudad o zona</label>
          <input id="public-city" maxLength={60} value={city} onChange={(event) => setCity(event.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="public-bio">Bio</label>
          <textarea id="public-bio" rows={3} maxLength={160} value={bio} onChange={(event) => setBio(event.target.value)} className={`${inputClass} resize-none`} />
        </div>
        <fieldset>
          <legend className={labelClass}>Aro del avatar</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {AVATAR_RINGS.map((item) => (
              <button key={item.value} type="button" aria-pressed={ring === item.value} onClick={() => setRing(item.value)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center text-[11px] font-bold transition ${ring === item.value ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-100" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}>
                <span className={`block rounded-full p-1 ${item.tone}`}><span className="block rounded-full bg-white p-0.5 dark:bg-slate-900"><Avatar src={profile.avatarUrl} name={profile.displayName} className="h-10 w-10" /></span></span>
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className={labelClass}>Enlaces rápidos (máximo {MAX_PROFILE_LINKS})</legend>
          {links.map((link, index) => (
            <div key={index} className="space-y-2 rounded-2xl border border-slate-200/80 p-3 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(LINK_KINDS) as ProfileLinkKind[]).map((kind) => (
                  <button key={kind} type="button" aria-pressed={link.kind === kind} onClick={() => editLink(index, { kind })} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${link.kind === kind ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-100" : "border-slate-200 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:text-slate-300"}`}>
                    <LinkIcon kind={kind} /> {LINK_KINDS[kind].label}
                  </button>
                ))}
                <button type="button" aria-label={`Quitar enlace ${index + 1}`} onClick={() => setLinks((list) => list.filter((_, position) => position !== index))} className="ml-auto grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input aria-label={`Dirección del enlace ${index + 1}`} maxLength={200} value={link.url} placeholder={LINK_KINDS[link.kind].placeholder} onChange={(event) => editLink(index, { url: event.target.value })} className={inputClass} />
            </div>
          ))}
          {links.length < MAX_PROFILE_LINKS ? (
            <button type="button" onClick={() => setLinks((list) => [...list, { kind: "instagram", url: "" }])} className={secondaryButtonClass}><Plus className="h-4 w-4" /> Añadir enlace</button>
          ) : null}
        </fieldset>
      </form>
    </CommunityModal>
  );
}

const BUSINESS_FIELDS: { key: keyof BusinessInfo; label: string }[] = [
  { key: "address", label: "Dirección" },
  { key: "hoursText", label: "Horarios" },
  { key: "phone", label: "Teléfono" },
  { key: "whatsapp", label: "WhatsApp" },
];

function BusinessModal({ organizationId, business, onClose }: { organizationId: string; business: BusinessInfo; onClose: () => void }) {
  const [info, setInfo] = useState(business);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (attempt(() => saveBusinessInfo(organizationId, info), "Datos del negocio actualizados")) onClose();
  };
  return (
    <CommunityModal
      title="Datos del negocio"
      description="Gestión de demostración: solo cambia este perfil social en tu dispositivo"
      icon={modalIcon(Store)}
      closeOnBackdrop={false}
      onBack={onClose}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form="community-business" className={primaryButtonClass}>Guardar datos</button>
        </>
      }
    >
      <form id="community-business" onSubmit={submit} className="space-y-4">
        {BUSINESS_FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label className={labelClass} htmlFor={`business-${key}`}>{label}</label>
            <input id={`business-${key}`} maxLength={120} value={info[key]} onChange={(event) => setInfo((current) => ({ ...current, [key]: event.target.value }))} className={inputClass} />
          </div>
        ))}
      </form>
    </CommunityModal>
  );
}

function QrModal({ userId, name, onClose }: { userId: string; name: string; onClose: () => void }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(profileUrl(userId), { errorCorrectionLevel: "M", margin: 2, width: 512, color: { dark: "#0F172A", light: "#FFFFFF" } })
      .then((url) => { if (active) setImage(url); })
      .catch((error: unknown) => {
        console.error("No se pudo generar el QR.", error);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [userId]);

  return (
    <CommunityModal title="QR del perfil" description={`Escanéalo para abrir el perfil de ${name}`} icon={modalIcon(QrCode)} onClose={onClose} footer={<button type="button" onClick={() => void copyLink(profileUrl(userId), "Enlace copiado")} className={secondaryButtonClass}><Link2 className="h-4 w-4" /> Copiar enlace</button>}>
      <div className="flex justify-center">
        {failed ? (
          <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-300">No pudimos generar el código.</p>
        ) : image ? (
          <img src={image} alt={`Código QR del perfil de ${name}`} className="h-56 w-56 rounded-2xl bg-white p-2" />
        ) : (
          <span className="h-56 w-56 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
        )}
      </div>
    </CommunityModal>
  );
}

function SafetyMenu({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    setReporting(false);
  };
  useDismiss(open, close, ref);
  const run = (action: () => void) => () => {
    close();
    action();
  };
  const item = "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.07]";

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Opciones de seguridad" data-tip="Seguridad" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))} className={`${secondaryButtonClass} ${open ? "" : "pf-tip pf-tip-end"}`}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div className="pf-rise absolute right-0 top-full z-30 mt-1 w-56 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-800">
          {reporting ? (
            <>
              <button type="button" className={item} onClick={() => setReporting(false)}><ChevronLeft className="h-4 w-4" /> ¿Por qué lo reportas?</button>
              {REPORT_REASONS.map((reason) => (
                <button key={reason} type="button" className={`${item} pl-9`} onClick={run(() => attempt(() => reportProfile(userId, reason), "Reporte guardado en este dispositivo (demo)"))}>{reason}</button>
              ))}
            </>
          ) : (
            <>
              <button type="button" className={item} onClick={run(() => void copyLink(profileUrl(userId), "Enlace copiado"))}><Link2 className="h-4 w-4 text-violet-500" /> Copiar enlace</button>
              <button type="button" className={item} onClick={run(() => attempt(() => muteAuthor({ id: userId, name }), `Silenciaste a ${name}`))}><VolumeX className="h-4 w-4 text-slate-500" /> Silenciar</button>
              <button type="button" className={item} onClick={run(() => attempt(() => setProfileBlocked({ id: userId, name }, true), `Bloqueaste a ${name}`))}><Ban className="h-4 w-4 text-rose-500" /> Bloquear</button>
              <button type="button" className={item} onClick={() => setReporting(true)}><Flag className="h-4 w-4 text-rose-500" /> Reportar perfil</button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function ProfileHeader({ profile, own, editable, metrics, common, onVisitor, actions }: {
  profile: PublicCommunityProfile;
  own: boolean;
  editable: boolean;
  metrics: { label: string; value: number }[];
  /** Neighbors in both the viewer's Manada and this one. */
  common: CommunityMember[];
  onVisitor: () => void;
  actions: React.ReactNode;
}) {
  const [dialog, setDialog] = useState<"avatarUrl" | "coverUrl" | "status" | "details" | "business" | "qr" | null>(null);
  const close = () => setDialog(null);
  const me = useMe();
  const ringTone = AVATAR_RINGS.find((item) => item.value === profile.avatarRing)!.tone;
  const camera = "pf-tip grid h-9 w-9 place-items-center rounded-full border border-white/60 bg-slate-950/65 text-white backdrop-blur-md transition hover:bg-slate-950/85";
  const statusClass = "inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-200";

  return (
    <section aria-label={`Perfil de ${profile.displayName}`} className="pf-bento-panel overflow-visible">
      <div className="relative">
        <Photo src={profile.coverUrl} alt="" className="h-64 w-full rounded-t-3xl sm:h-72 lg:h-80" style={{ objectPosition: `50% ${profile.coverPositionY}%` }} />
        {editable ? (
          <button type="button" aria-label="Cambiar portada" data-tip="Cambiar portada" onClick={() => setDialog("coverUrl")} className={`pf-tip-end absolute right-3 top-3 ${camera}`}>
            <Camera className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <div className="space-y-4 px-5 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="relative -mt-12 sm:-mt-14">
            <span className={`block rounded-full p-1 ${ringTone}`}>
              <span className="block rounded-full bg-white p-0.5 dark:bg-slate-900">
                <Avatar src={profile.avatarUrl} name={profile.displayName} className="h-24 w-24 sm:h-28 sm:w-28" />
              </span>
            </span>
            {editable ? (
              <span className="absolute bottom-0 right-0">
                <button type="button" aria-label="Cambiar foto de Comunidad" data-tip="Cambiar foto" onClick={() => setDialog("avatarUrl")} className={`pf-tip-top ${camera}`}>
                  <Camera className="h-4 w-4" />
                </button>
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-3">
            {editable ? (
              <>
                <button type="button" onClick={() => setDialog("details")} className={primaryButtonClass}><Pencil className="h-4 w-4" /> Editar perfil público</button>
                <button type="button" onClick={onVisitor} className={secondaryButtonClass}><Eye className="h-4 w-4" /> Ver como visitante</button>
              </>
            ) : actions}
            {profile.business ? (
              <button type="button" onClick={() => setDialog("business")} className={secondaryButtonClass}><Store className="h-4 w-4" /> Editar datos del negocio (demo)</button>
            ) : null}
            <button type="button" onClick={() => void copyLink(profileUrl(profile.userId), "Enlace copiado")} className={secondaryButtonClass}><Link2 className="h-4 w-4" /> Copiar enlace</button>
            <button type="button" aria-label="QR del perfil" data-tip="QR del perfil" onClick={() => setDialog("qr")} className={`pf-tip pf-tip-end ${secondaryButtonClass}`}><QrCode className="h-4 w-4" /></button>
            {own ? null : <SafetyMenu userId={profile.userId} name={profile.displayName} />}
          </div>
        </div>
        <div className="space-y-1.5">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {profile.displayName}
            {profile.verified ? <VerifiedSeal /> : null}
            <RoleBadge badge={profile.badge} />
          </h1>
          <p className="text-sm text-slate-400">@{profile.handle}</p>
          {editable ? (
            <button type="button" onClick={() => setDialog("status")} className={`${statusClass} transition hover:border-emerald-400`}>
              <span className="truncate">{profile.liveStatus || "Añadir estado"}</span> <Pencil className="h-3 w-3 shrink-0" />
            </button>
          ) : profile.liveStatus ? <p className={statusClass}>{profile.liveStatus}</p> : null}
          {profile.bio ? <p className="break-words text-sm text-slate-700 dark:text-slate-200">{profile.bio}</p> : null}
          {profile.city ? <p className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400"><MapPin className="h-3.5 w-3.5 text-rose-500" /> {profile.city}</p> : null}
          {profile.links.length ? (
            <ul className="flex flex-wrap gap-1.5 pt-1">
              {profile.links.map((link) => (
                <li key={`${link.kind}-${link.url}`}>
                  <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-violet-400 hover:text-violet-600 dark:border-white/10 dark:text-slate-300 dark:hover:text-violet-300">
                    <LinkIcon kind={link.kind} /> {linkText(link)}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {own ? null : (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {common.length ? (
              <span className="flex -space-x-2">
                {common.slice(0, 3).map((item) => <AvatarHover key={item.id} profile={profileFor(item.name, item.avatar, common, me)} size="h-7 w-7" ringed />)}
              </span>
            ) : <Users className="h-4 w-4 text-violet-500" />}
            <span>
              En común contigo: {common.length} {common.length === 1 ? "amigo" : "amigos"} en común · {profile.city.split(",").pop()?.trim()}
            </span>
          </div>
        )}
        <dl className="grid grid-cols-4 gap-2 border-t border-slate-200/70 pt-4 text-center dark:border-white/10">
          {metrics.map((item) => (
            <div key={item.label} className="flex flex-col-reverse">
              <dt className="truncate text-[11px] font-semibold text-slate-400">{item.label}</dt>
              <dd className="text-lg font-extrabold text-slate-900 dark:text-white">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {editable && (dialog === "avatarUrl" || dialog === "coverUrl") ? <PhotoPickerModal field={dialog} current={profile[dialog]} currentPositionY={profile.coverPositionY} onClose={close} /> : null}
      {editable && dialog === "status" ? <StatusModal current={profile.liveStatus} onClose={close} /> : null}
      {editable && dialog === "details" ? <DetailsModal profile={profile} onClose={close} /> : null}
      {dialog === "business" && profile.business && profile.organizationId ? <BusinessModal organizationId={profile.organizationId} business={profile.business} onClose={close} /> : null}
      {dialog === "qr" ? <QrModal userId={profile.userId} name={profile.displayName} onClose={close} /> : null}
    </section>
  );
}
