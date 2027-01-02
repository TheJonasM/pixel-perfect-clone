import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { BarChart3, Footprints, ImagePlay, ImagePlus, Images, Music2, PawPrint, PenSquare, Plus, Sparkles, X, type LucideIcon } from "lucide-react";
import { inputClass, labelClass, PillGroup, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { Switch } from "@/components/ui/switch";
import { createPost, DEMO_CLIPS, ME_ID, type VideoUpload } from "@/services/communityService";
import { listPets } from "@/services/petsService";
import type { CommunityAudience, CommunityPoll, CommunityTrack, PollBarStyle, PollTheme, PostCategory, PostMediaType } from "@/types/community";
import type { PetProfile } from "@/types/pets";
import { CommunityModal } from "./CommunityModal";
import { CommunityVideoPlayer } from "./CommunityVideoPlayer";
import { BAR_STYLES, POLL_THEMES, PollView } from "./PollView";
import { attempt, Avatar, GifMedia, GifPicker, readMedia, TrackPicker, useMe } from "./shared";
import { readVideo } from "./videoStore";

const FORM_ID = "community-post-form";
const SAMPLE_VOTES = [12, 8, 5, 3];
const MAX_PHOTOS = 6;

const demoPhoto = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;
const DEMO_SETS = [
  { label: "Rescate", photos: ["1583337130417-3346a1be7dee", "1552053831-71594a27632d", "1587300003388-59208cc962cb"].map(demoPhoto) },
  { label: "Paseo", photos: ["1587300003388-59208cc962cb", "1552053831-71594a27632d"].map(demoPhoto) },
];

const CATEGORIES: { value: PostCategory; label: string }[] = [
  { value: "general", label: "Publicación general" },
  { value: "reunion", label: "Reencuentro" },
  { value: "moment", label: "Día a día" },
  { value: "tip", label: "Consejo" },
];

type Panel = "gif" | "music";
export type ComposerTool = "media" | Panel;

function Tool({ icon: Icon, label, tip, active, onClick }: { icon: LucideIcon; label: string; tip: string; active: boolean; onClick: () => void }): ReactNode {
  return (
    <button type="button" aria-pressed={active} data-tip={tip} onClick={onClick} className={`pf-tip pf-tip-top ${secondaryButtonClass} ${active ? "border-violet-400! bg-violet-50 dark:bg-violet-500/15" : ""}`}>
      <Icon className="h-4 w-4 text-violet-500" /> {label}
    </button>
  );
}

export function CreatePostModal({ initialTool, onClose, onCreated }: { initialTool?: ComposerTool; onClose: () => void; onCreated: () => void }) {
  const me = useMe();
  const [audience, setAudience] = useState<CommunityAudience>("community");
  const [category, setCategory] = useState<PostCategory>("general");
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [petIds, setPetIds] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [beforeAfter, setBeforeAfter] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [text, setText] = useState("");
  const [media, setMedia] = useState<{ type: PostMediaType; url: string } | null>(null);
  const [track, setTrack] = useState<CommunityTrack | null>(null);
  const [panel, setPanel] = useState<Panel | null>(initialTool === "gif" || initialTool === "music" ? initialTool : null);
  const [walkOn, setWalkOn] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickerOpened = useRef(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [pollOn, setPollOn] = useState(false);
  const [pollTheme, setPollTheme] = useState<PollTheme>("pawfinds");
  const [barStyle, setBarStyle] = useState<PollBarStyle>("rounded");
  const [place, setPlace] = useState("");
  const [day, setDay] = useState("Sábado");
  const [time, setTime] = useState("9:00 a. m.");
  const [error, setError] = useState("");
  const [upload, setUpload] = useState<VideoUpload | null>(null);
  const objectUrls = useRef<string[]>([]);
  const publishedUrl = useRef("");

  // Uploads that were never published are released.
  useEffect(() => () => {
    objectUrls.current.filter((url) => url !== publishedUrl.current).forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const pickClip = (clip: VideoUpload) => {
    setPhotos([]);
    setUpload(clip);
    setMedia({ type: "video", url: clip.mediaUrl });
    setError("");
  };

  useEffect(() => {
    listPets().then(setPets).catch((reason: unknown) => {
      console.error("No se pudieron cargar tus mascotas.", reason);
      setError("No se pudieron cargar tus mascotas.");
    });
  }, []);

  useEffect(() => {
    if (initialTool !== "media" || pickerOpened.current) return;
    pickerOpened.current = true;
    fileRef.current?.click();
  }, [initialTool]);

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    try {
      if (files.some((file) => file.type.startsWith("video/"))) {
        if (files.length > 1) return setError("Sube varias fotos, o un solo video o GIF.");
        const video = await readVideo(files[0]!);
        objectUrls.current.push(video.mediaUrl);
        return pickClip(video);
      }
      const loaded = [];
      for (const file of files.slice(0, MAX_PHOTOS)) loaded.push(await readMedia(file));
      const images = loaded.filter((item) => item.type === "image").map((item) => item.url);
      if (images.length === loaded.length) {
        setMedia(null);
        setPhotos((current) => [...current, ...images].slice(0, MAX_PHOTOS));
        setError(photos.length + files.length > MAX_PHOTOS ? `Puedes publicar hasta ${MAX_PHOTOS} fotos.` : "");
      } else if (loaded.length === 1) {
        setPhotos([]);
        setMedia(loaded[0]!);
        setError("");
      } else {
        setError("Sube varias fotos, o un solo video o GIF.");
      }
    } catch (reason) {
      console.error("No se pudo leer el archivo de la publicación.", reason);
      setError(reason instanceof Error ? reason.message : "No se pudo leer el archivo.");
    }
    return undefined;
  };

  const togglePanel = (next: Panel) => setPanel((current) => (current === next ? null : next));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const choices = options.map((option) => option.trim()).filter(Boolean);
    if (pollOn && (!question.trim() || choices.length < 2)) return setError("La encuesta necesita una pregunta y al menos dos opciones.");
    if (walkOn && !place.trim()) return setError("Indica el punto de encuentro del paseo.");
    if (!text.trim() && !media && !photos.length && !track && !pollOn && !walkOn) return setError("Escribe algo o agrega una foto, GIF o canción.");

    const petTags = pets
      .filter((item) => petIds.includes(item.id))
      .map((item) => ({ id: item.id, name: item.name, breed: item.breed, avatar: item.photoUrl }));
    const attached = media?.type === "video" && upload?.mediaUrl === media.url ? upload : undefined;
    const published = attempt(() => createPost({
      authorId: ME_ID,
      authorName: me.name,
      authorHandle: me.handle,
      authorAvatar: me.avatar,
      authorBadge: me.roleBadge ?? "Tutor",
      location: me.city || "La Ceja",
      audience,
      category: walkOn && category === "general" ? "playdate" : category,
      text: text.trim(),
      mediaType: photos.length ? "image" : media?.type ?? "none",
      ...(media ? { mediaUrl: media.url } : {}),
      ...(photos.length ? { mediaUrl: photos[0]! } : {}),
      ...(photos.length > 1 ? { mediaUrls: photos, beforeAfter } : {}),
      ...(petTags.length ? { petTag: petTags[0]!, petTags } : {}),
      ...(aiGenerated ? { aiGenerated } : {}),
      ...(track ? { musicTrack: track } : {}),
      ...(category === "reunion" ? { reunionBadge: "Reencuentro feliz" } : {}),
      ...(walkOn
        ? { playdate: { place: place.trim(), dateLabel: `${day} · ${time}`, attendeesCount: 1, joined: true } }
        : {}),
      ...(pollOn
        ? { poll: { question: question.trim(), options: choices.map((label, index) => ({ id: `option-${index}`, label, votes: 0 })), theme: pollTheme, barStyle } }
        : {}),
    }, attached), "Publicación compartida");
    if (published) {
      publishedUrl.current = attached?.mediaUrl ?? "";
      onCreated();
      onClose();
    }
    return undefined;
  };

  const preview: CommunityPoll = {
    question: question.trim() || "Tu pregunta aparecerá aquí",
    options: options.map((option, index) => ({ id: `option-${index}`, label: option.trim() || `Opción ${index + 1}`, votes: SAMPLE_VOTES[index] ?? 1 })),
    userVotedOptionId: "option-0",
    theme: pollTheme,
    barStyle,
  };

  return (
    <CommunityModal
      title="Nueva publicación"
      description="Cuéntale a tu barrio qué está pasando con tu manada"
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><PenSquare className="h-5 w-5" /></span>}
      closeOnBackdrop={false}
      onBack={panel ? () => setPanel(null) : undefined}
      onClose={onClose}
      footer={
        <>
          {error ? <p role="alert" className="mr-auto basis-full text-xs font-semibold text-rose-600 dark:text-rose-300 sm:basis-0 sm:grow">{error}</p> : null}
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form={FORM_ID} className={primaryButtonClass}>Publicar</button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} onChange={() => setError("")} className="space-y-4">
        <PillGroup label="Audiencia" value={audience} onChange={setAudience} choices={[{ value: "community", label: "Comunidad" }, { value: "friends", label: "Solo mis amigos" }]} />
        <PillGroup label="Categoría" value={category} onChange={setCategory} choices={CATEGORIES} />

        {pets.length ? (
          <fieldset className="min-w-0">
            <legend className={labelClass}>Etiquetar mascota</legend>
            <div className="flex flex-wrap gap-2">
              {pets.map((pet) => (
                <button
                  key={pet.id}
                  type="button"
                  aria-pressed={petIds.includes(pet.id)}
                  onClick={() => setPetIds((current) => (current.includes(pet.id) ? current.filter((id) => id !== pet.id) : [...current, pet.id]))}
                  className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-bold transition ${petIds.includes(pet.id) ? "border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500 dark:bg-violet-500/15 dark:text-violet-200" : "border-slate-200/95 text-slate-600 hover:border-violet-300 dark:border-white/12 dark:text-slate-300"}`}
                >
                  <Avatar src={pet.photoUrl} name={pet.name} className="h-7 w-7" /> <PawPrint className="h-3.5 w-3.5" /> {pet.name}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div>
          <label className={labelClass} htmlFor="post-text">¿Qué quieres contar?</label>
          <textarea id="post-text" rows={3} maxLength={600} value={text} onChange={(event) => setText(event.target.value)} placeholder="Lo que quieras compartir con tus vecinos…" className={`${inputClass} resize-none`} />
        </div>

        {walkOn ? (
          <div className="space-y-3 rounded-2xl border border-emerald-200/80 p-3 dark:border-emerald-300/20">
            <div>
              <label className={labelClass} htmlFor="post-place">Punto de encuentro</label>
              <input id="post-place" maxLength={80} value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Ej. Parque Principal de La Ceja" className={inputClass} />
            </div>
            <PillGroup label="Día" value={day} onChange={setDay} choices={["Hoy", "Mañana", "Sábado", "Domingo"].map((value) => ({ value, label: value }))} />
            <PillGroup label="Hora" value={time} onChange={setTime} choices={["7:00 a. m.", "9:00 a. m.", "4:00 p. m.", "6:00 p. m."].map((value) => ({ value, label: value }))} />
          </div>
        ) : null}

        {photos.length ? (
          <div className="space-y-2">
            <ul className="grid grid-cols-3 gap-2">
              {photos.map((src, position) => (
                <li key={position} className="relative">
                  <img src={src} alt={`Foto ${position + 1}`} className="h-24 w-full rounded-xl object-cover" />
                  {beforeAfter && photos.length > 1 ? (
                    <span className="absolute bottom-1 left-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-900">{position ? "Después" : "Antes"}</span>
                  ) : null}
                  <button type="button" aria-label={`Quitar foto ${position + 1}`} onClick={() => setPhotos((current) => current.filter((_, item) => item !== position))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-slate-950/70 text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-slate-400">{photos.length}/{MAX_PHOTOS} fotos</p>
          </div>
        ) : null}

        {media?.url ? (
          <div className="relative">
            {media.type === "video" && upload ? (
              <CommunityVideoPlayer key={media.url} variant="preview" label="Vista previa" video={{ captions: [], ...upload, id: "preview", authorId: ME_ID, createdAt: "", updatedAt: "" }} />
            ) : null}
            {media.type === "image" ? <img src={media.url} alt="Vista previa" className="max-h-72 w-full rounded-2xl object-cover" /> : null}
            {media.type === "gif" ? <GifMedia value={media.url} className="h-52 w-full" /> : null}
            <button type="button" aria-label="Quitar archivo" data-tip="Quitar archivo" onClick={() => setMedia(null)} className="pf-tip pf-tip-end absolute! right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-slate-950/70 text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <label data-tip="Subir hasta 6 fotos o un video" className={`pf-tip pf-tip-top ${secondaryButtonClass} cursor-pointer focus-within:ring-2 focus-within:ring-violet-500/40`}>
            <ImagePlus className="h-4 w-4 text-violet-500" /> Fotos o video
            <input ref={fileRef} type="file" multiple accept="image/*,video/*" onChange={(event) => void onFiles(event)} className="sr-only" />
          </label>
          <Tool icon={ImagePlay} label="GIF" tip="Elegir un GIF" active={panel === "gif"} onClick={() => togglePanel("gif")} />
          <Tool icon={Music2} label={track ? track.title : "Canción"} tip="Añadir una canción" active={panel === "music" || Boolean(track)} onClick={() => togglePanel("music")} />
          <Tool icon={Footprints} label="Paseo / Encuentro" tip="Organizar un paseo" active={walkOn} onClick={() => { setWalkOn((value) => !value); setError(""); }} />
          <Tool icon={BarChart3} label="Encuesta" tip="Diseñar una encuesta" active={pollOn} onClick={() => { setPollOn((value) => !value); setError(""); }} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-400">Videos de demostración:</span>
          {DEMO_CLIPS.map((clip) => (
            <button key={clip.id} type="button" aria-pressed={media?.url === clip.mediaUrl} onClick={() => pickClip(clip)} className={secondaryButtonClass}>{clip.label}</button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400"><Images className="h-3.5 w-3.5" /> Sets de demostración:</span>
          {DEMO_SETS.map((set) => (
            <button key={set.label} type="button" onClick={() => { setMedia(null); setPhotos(set.photos); setError(""); }} className={secondaryButtonClass}>{set.label}</button>
          ))}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {photos.length > 1 ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Switch checked={beforeAfter} onCheckedChange={setBeforeAfter} /> Antes y Después
            </label>
          ) : null}
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Switch checked={aiGenerated} onCheckedChange={setAiGenerated} /> <Sparkles className="h-3.5 w-3.5 text-violet-500" /> Creado con IA
          </label>
        </div>

        {panel === "gif" ? (
          <GifPicker
            {...(media?.type === "gif" ? { selected: media.url } : {})}
            onSelect={(id) => { setPhotos([]); setMedia({ type: "gif", url: id }); setPanel(null); }}
          />
        ) : null}
        {panel === "music" ? <TrackPicker selected={track} onSelect={setTrack} /> : null}

        {pollOn ? (
          <section aria-label="Diseñador de encuesta" className="pf-rise space-y-4 rounded-3xl border border-violet-200/80 p-3 dark:border-violet-300/20 sm:p-4">
            <div className="space-y-2">
              <input aria-label="Pregunta de la encuesta" maxLength={140} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta para tus vecinos" className={inputClass} />
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    aria-label={`Opción ${index + 1}`}
                    maxLength={60}
                    value={option}
                    onChange={(event) => setOptions((current) => current.map((item, position) => (position === index ? event.target.value : item)))}
                    placeholder={`Opción ${index + 1}`}
                    className={inputClass}
                  />
                  {options.length > 2 ? (
                    <button type="button" aria-label={`Quitar opción ${index + 1}`} data-tip="Quitar opción" onClick={() => setOptions((current) => current.filter((_, position) => position !== index))} className="pf-tip pf-tip-end grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15">
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              ))}
              {options.length < 4 ? (
                <button type="button" onClick={() => setOptions((current) => [...current, ""])} className={secondaryButtonClass}>
                  <Plus className="h-4 w-4" /> Agregar opción
                </button>
              ) : null}
            </div>

            <fieldset>
              <legend className={labelClass}>Tema de diseño</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {POLL_THEMES.map((theme) => (
                  <button
                    key={theme.value}
                    type="button"
                    aria-pressed={pollTheme === theme.value}
                    onClick={() => setPollTheme(theme.value)}
                    className={`rounded-2xl border p-1.5 text-[11px] font-bold transition hover:-translate-y-0.5 ${pollTheme === theme.value ? "border-violet-500 text-violet-700 ring-1 ring-violet-500 dark:text-violet-200" : "border-slate-200/90 text-slate-600 dark:border-white/10 dark:text-slate-300"}`}
                  >
                    <span aria-hidden="true" className={`mb-1 block h-6 w-full rounded-xl bg-gradient-to-r ${theme.value === "night" ? "from-slate-900 to-slate-600" : theme.gradient}`} />
                    {theme.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <PillGroup label="Estilo de barras" value={barStyle} onChange={setBarStyle} choices={BAR_STYLES} />

            <div>
              <p className={labelClass}>Vista previa en vivo</p>
              <PollView poll={preview} preview />
            </div>
          </section>
        ) : null}
      </form>
    </CommunityModal>
  );
}
