import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Clapperboard, PawPrint, Sparkles, Upload } from "lucide-react";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { Switch } from "@/components/ui/switch";
import { createShort, DEMO_CLIPS, ME_ID, type VideoUpload } from "@/services/communityService";
import { listPets } from "@/services/petsService";
import type { PetProfile } from "@/types/pets";
import { CommunityModal } from "./CommunityModal";
import { attempt, Avatar } from "./shared";
import { readVideo } from "./videoStore";

const FORM_ID = "community-short-form";
const MAX_HASHTAGS = 5;

const parseHashtags = (value: string) =>
  [...new Set(value.split(/[\s,]+/).map((word) => word.replace(/[^\p{L}\p{N}_]/gu, "")).filter(Boolean))]
    .slice(0, MAX_HASHTAGS)
    .map((word) => `#${word}`);

export function CreateShortModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [video, setVideo] = useState<VideoUpload | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [petId, setPetId] = useState("");
  const [aiGenerated, setAiGenerated] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const objectUrls = useRef<string[]>([]);
  const publishedUrl = useRef("");

  useEffect(() => {
    listPets().then(setPets).catch((reason: unknown) => {
      console.error("No se pudieron cargar tus mascotas.", reason);
      setError("No se pudieron cargar tus mascotas.");
    });
  }, []);

  // Uploads that were never published are released.
  useEffect(() => () => {
    objectUrls.current.filter((url) => url !== publishedUrl.current).forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReading(true);
    setError("");
    try {
      const upload = await readVideo(file);
      objectUrls.current.push(upload.mediaUrl);
      setVideo(upload);
    } catch (reason) {
      console.error("No se pudo leer el video del Short.", reason);
      setError(reason instanceof Error ? reason.message : "No se pudo leer el video.");
    } finally {
      setReading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!video) return setError("Sube un video o elige un clip de demostración.");
    if (!title.trim()) return setError("Ponle un título a tu Short.");
    const pet = pets.find((item) => item.id === petId);
    let id = "";
    const done = attempt(() => {
      id = createShort({
        ...video,
        authorId: ME_ID,
        title: title.trim(),
        caption: caption.trim(),
        hashtags: parseHashtags(hashtags),
        ...(pet ? { petTag: { id: pet.id, name: pet.name, breed: pet.breed, avatar: pet.photoUrl } } : {}),
        ...(aiGenerated ? { aiGenerated } : {}),
      });
    }, "Short publicado");
    if (done) {
      publishedUrl.current = video.mediaUrl;
      onCreated(id);
    }
    return undefined;
  };

  return (
    <CommunityModal
      title="Crear Short"
      description="Un video vertical corto para tu barrio"
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><Clapperboard className="h-5 w-5" /></span>}
      closeOnBackdrop={false}
      onClose={onClose}
      footer={
        <>
          {error ? <p role="alert" className="mr-auto basis-full text-xs font-semibold text-rose-600 dark:text-rose-300 sm:basis-0 sm:grow">{error}</p> : null}
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form={FORM_ID} disabled={reading} className={primaryButtonClass}>Publicar Short</button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} onChange={() => setError("")} className="grid gap-4 sm:grid-cols-[11rem_1fr]">
        <div className="mx-auto w-40 space-y-2 sm:w-full">
          <div className="aspect-[9/16] overflow-hidden rounded-2xl bg-slate-950">
            {video ? (
              <video key={video.mediaUrl} src={video.mediaUrl} muted loop playsInline autoPlay className="h-full w-full object-cover motion-reduce:hidden" />
            ) : (
              <p className="grid h-full place-items-center p-3 text-center text-xs font-semibold text-white/70">{reading ? "Leyendo video…" : "Vista previa 9:16"}</p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="space-y-2">
            <p className={labelClass}>Video</p>
            <label className={`${secondaryButtonClass} cursor-pointer focus-within:ring-2 focus-within:ring-violet-500/40`}>
              <Upload className="h-4 w-4 text-violet-500" /> Subir mi video
              <input type="file" accept="video/*" onChange={(event) => void onFile(event)} className="sr-only" />
            </label>
            <div className="flex flex-wrap gap-2">
              {DEMO_CLIPS.map((clip) => (
                <button key={clip.id} type="button" aria-pressed={video?.mediaUrl === clip.mediaUrl} onClick={() => { setVideo(clip); setError(""); }} className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${video?.mediaUrl === clip.mediaUrl ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200" : "border-slate-200/95 text-slate-600 hover:border-violet-300 dark:border-white/12 dark:text-slate-300"}`}>
                  {clip.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="short-title">Título</label>
            <input id="short-title" maxLength={60} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ej. El baño de Luna" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="short-caption">Descripción</label>
            <textarea id="short-caption" rows={2} maxLength={200} value={caption} onChange={(event) => setCaption(event.target.value)} className={`${inputClass} resize-none`} />
          </div>
          <div>
            <label className={labelClass} htmlFor="short-hashtags">Hashtags</label>
            <input id="short-hashtags" maxLength={100} value={hashtags} onChange={(event) => setHashtags(event.target.value)} placeholder="#Paseo #LaCeja" className={inputClass} />
          </div>

          {pets.length ? (
            <fieldset className="min-w-0">
              <legend className={labelClass}>Etiquetar mascota</legend>
              <div className="flex flex-wrap gap-2">
                {pets.map((pet) => (
                  <button key={pet.id} type="button" aria-pressed={petId === pet.id} onClick={() => setPetId(petId === pet.id ? "" : pet.id)} className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-bold ${petId === pet.id ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200" : "border-slate-200/95 text-slate-600 dark:border-white/12 dark:text-slate-300"}`}>
                    <Avatar src={pet.photoUrl} name={pet.name} className="h-7 w-7" /> <PawPrint className="h-3.5 w-3.5" /> {pet.name}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Switch checked={aiGenerated} onCheckedChange={setAiGenerated} /> <Sparkles className="h-3.5 w-3.5 text-violet-500" /> Creado con IA
          </label>
          <p className="text-[11px] text-slate-400">Demo: un video propio solo se puede reproducir durante esta sesión.</p>
        </div>
      </form>
    </CommunityModal>
  );
}
