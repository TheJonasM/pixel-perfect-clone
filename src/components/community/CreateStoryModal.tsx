import { useState, type ChangeEvent, type FormEvent } from "react";
import { CircleDashed, ImagePlus, Sparkles, Type, X } from "lucide-react";
import { inputClass, labelClass, PillGroup, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { createStory, GIF_CATALOG, ME_ID } from "@/services/communityService";
import type { CommunityAudience, CommunityTrack, StickerPosition, StoryFilter, StoryLayout } from "@/types/community";
import { CommunityModal } from "./CommunityModal";
import {
  attempt, LocationSticker, readMedia, STICKER_POSITION, STORY_FILTERS, STORY_LAYOUTS, StoryMedia, StoryMusicWidget,
  TrackPicker, useMe,
} from "./shared";

const FORM_ID = "community-story-form";

type Design = StoryLayout | "text";

const SLOT_LABELS: Record<StoryLayout, string[]> = {
  single: ["Tu foto"],
  collage: ["Antes", "Después"],
  rows: ["Arriba", "Abajo"],
  trio: ["Grande", "Izquierda", "Derecha"],
  grid: ["Foto 1", "Foto 2", "Foto 3", "Foto 4"],
};

const SAMPLES = GIF_CATALOG.map((item) => item.image);

const PLACES = ["Parque Principal · La Ceja", "Viva La Ceja", "San Nicolás"];

const NEXT_POSITION: Record<StickerPosition, StickerPosition> = { top: "middle", middle: "bottom", bottom: "top" };

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:-translate-y-0.5 ${active ? "border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500 dark:bg-violet-500/15 dark:text-violet-200" : "border-slate-200/95 text-slate-600 hover:border-violet-300 dark:border-white/12 dark:text-slate-300"}`;

const designClass = (active: boolean) =>
  `flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center text-[10px] font-bold leading-tight transition hover:-translate-y-0.5 ${active ? "border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500 dark:bg-violet-500/15 dark:text-violet-200" : "border-slate-200/95 text-slate-500 hover:border-violet-300 dark:border-white/12 dark:text-slate-400"}`;

function PhotoSlot({ label, value, onFile, onSample, onClear }: { label: string; value: string; onFile: (file: File) => void; onSample: () => void; onClear: () => void }) {
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  };
  if (value) {
    return (
      <div className="pf-rise relative">
        <img src={value} alt={label} className="h-28 w-full rounded-2xl object-cover" />
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-white">{label}</span>
        <button type="button" aria-label={`Quitar ${label.toLowerCase()}`} data-tip="Quitar foto" onClick={onClear} className="pf-tip pf-tip-end absolute! right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-slate-950/70 text-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }
  return (
    <div className="flex h-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300/90 p-2 dark:border-white/15">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold text-slate-700 transition focus-within:ring-2 focus-within:ring-violet-500/40 hover:text-violet-600 dark:text-slate-200">
        <ImagePlus className="h-4 w-4 text-violet-500" /> {label}
        <input type="file" accept="image/*" onChange={change} className="sr-only" />
      </label>
      <button type="button" aria-label={`Usar una foto de ejemplo en ${label.toLowerCase()}`} onClick={onSample} className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 transition hover:bg-violet-100 active:scale-95 dark:bg-violet-500/15 dark:text-violet-200">
        <Sparkles className="h-3 w-3" /> Ejemplo
      </button>
    </div>
  );
}

export function CreateStoryModal({ onClose, onCreated }: { onClose: () => void; onCreated: (audience: CommunityAudience) => void }) {
  const me = useMe();
  const [design, setDesign] = useState<Design>("single");
  const [photos, setPhotos] = useState<string[]>(["", "", "", ""]);
  const [filter, setFilter] = useState<StoryFilter>("original");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [stickerAt, setStickerAt] = useState<StickerPosition>("top");
  const [audience, setAudience] = useState<CommunityAudience>("friends");
  const [track, setTrack] = useState<CommunityTrack | null>(null);
  const [playing, setPlaying] = useState(true);
  const [error, setError] = useState("");

  const slots = design === "text" ? [] : SLOT_LABELS[design];
  const chosen = slots.map((_, index) => photos[index] ?? "");

  const setPhoto = (index: number, url: string) => {
    setPhotos((current) => current.map((item, position) => (position === index ? url : item)));
    setError("");
  };

  const upload = async (file: File, index: number) => {
    try {
      const media = await readMedia(file);
      if (media.type === "video") throw new Error("Las historias de la demo admiten solo fotos.");
      setPhoto(index, media.url);
    } catch (reason) {
      console.error("No se pudo leer el archivo de la historia.", reason);
      setError(reason instanceof Error ? reason.message : "No se pudo leer el archivo.");
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (chosen.some((url) => !url)) {
      return setError(design === "single" ? "Sube una foto para tu historia." : `Completa las ${slots.length} fotos de este diseño.`);
    }
    if (design === "text" && !caption.trim()) return setError("Escribe el texto de tu historia.");
    const [image = "", secondImage, ...moreImages] = chosen;
    const published = attempt(() => createStory({
      authorId: ME_ID,
      authorName: me.name,
      authorAvatar: me.avatar,
      audience,
      kind: "moment",
      image,
      caption: caption.trim(),
      location: location.trim(),
      ...(design !== "text" && design !== "single" ? { layout: design } : {}),
      ...(secondImage ? { secondImage } : {}),
      ...(moreImages.length ? { moreImages } : {}),
      ...(design !== "text" && filter !== "original" ? { filter } : {}),
      ...(location.trim() && stickerAt !== "top" ? { stickerAt } : {}),
      ...(track ? { musicTrack: { title: track.title, artist: track.artist } } : {}),
    }), "Historia publicada");
    if (published) {
      onCreated(audience);
      onClose();
    }
    return undefined;
  };

  const emptyPreview = design !== "text" && chosen.every((url) => !url);
  const thumbnail = chosen.find(Boolean) ?? SAMPLES[SAMPLES.length - 1] ?? "";
  const [previewImage = "", previewSecond = "", ...previewMore] = chosen;

  return (
    <CommunityModal
      title="Estudio de historias"
      description="Comparte un momento con tu barrio o solo con tus amigos"
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><CircleDashed className="h-5 w-5" /></span>}
      closeOnBackdrop={false}
      onClose={onClose}
      footer={
        <>
          {error ? <p role="alert" className="mr-auto basis-full text-xs font-semibold text-rose-600 dark:text-rose-300 sm:basis-0 sm:grow">{error}</p> : null}
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
          <button type="submit" form={FORM_ID} className={primaryButtonClass}>Publicar historia</button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} onChange={() => setError("")} className="grid items-start gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
        <figure aria-label="Vista previa" className="relative mx-auto aspect-[9/16] w-[220px] overflow-hidden rounded-3xl bg-slate-900 text-white shadow-xl ring-1 ring-slate-900/10 dark:ring-white/10 sm:sticky sm:top-0">
          {emptyPreview ? (
            <span className="grid h-full place-items-center p-4 text-center text-xs font-semibold text-white/60">
              <span className="flex flex-col items-center gap-2"><ImagePlus className="h-8 w-8" /> Tu foto aparecerá aquí</span>
            </span>
          ) : (
            <StoryMedia
              story={{
                image: previewImage,
                caption: caption || "Tu mensaje aquí",
                filter,
                secondImage: previewSecond,
                moreImages: previewMore,
                layout: design === "text" ? "single" : design,
              }}
              className="h-full w-full text-xl"
              labels
            />
          )}
          {location.trim() ? (
            <div className={`pointer-events-none absolute inset-0 flex justify-center p-3 ${STICKER_POSITION[stickerAt]}`}>
              <button type="button" aria-label="Mover el sticker de ubicación" data-tip="Toca para moverlo" onClick={() => setStickerAt((current) => NEXT_POSITION[current])} className="pf-tip pointer-events-auto h-fit max-w-full transition hover:scale-105 active:scale-95">
                <LocationSticker place={location.trim()} />
              </button>
            </div>
          ) : null}
          <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 bg-gradient-to-t from-slate-950/80 to-transparent p-3 pt-10">
            {track ? <StoryMusicWidget track={track} playing={playing} onToggle={() => setPlaying((value) => !value)} /> : null}
            {design !== "text" && caption.trim() ? <span className="break-words text-xs font-semibold leading-snug">{caption}</span> : null}
          </figcaption>
        </figure>

        <div className="min-w-0 space-y-4">
          <fieldset className="min-w-0">
            <legend className={labelClass}>Diseño</legend>
            <div className="grid grid-cols-3 gap-2">
              {STORY_LAYOUTS.map((item) => (
                <button key={item.value} type="button" aria-pressed={design === item.value} onClick={() => { setDesign(item.value); setError(""); }} className={designClass(design === item.value)}>
                  <span aria-hidden="true" className={`grid h-10 w-7 gap-0.5 ${item.grid}`}>
                    {item.cells.map((cell, position) => <span key={position} className={`rounded-[3px] bg-current opacity-60 ${cell}`} />)}
                  </span>
                  {item.label}
                </button>
              ))}
              <button type="button" aria-pressed={design === "text"} onClick={() => { setDesign("text"); setError(""); }} className={designClass(design === "text")}>
                <span aria-hidden="true" className="grid h-10 w-7 place-items-center rounded-[5px] bg-gradient-to-br from-rose-500 to-violet-600 text-white"><Type className="h-4 w-4" /></span>
                Solo texto
              </button>
            </div>
          </fieldset>

          {design !== "text" ? (
            <div className={`grid gap-2 ${slots.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {slots.map((label, index) => (
                <PhotoSlot
                  key={`${design}-${label}`}
                  label={label}
                  value={photos[index] ?? ""}
                  onFile={(file) => void upload(file, index)}
                  onSample={() => setPhoto(index, SAMPLES.find((url) => !photos.includes(url)) ?? SAMPLES[index] ?? "")}
                  onClear={() => setPhoto(index, "")}
                />
              ))}
            </div>
          ) : null}

          {design !== "text" ? (
            <fieldset className="min-w-0">
              <legend className={labelClass}>Filtro</legend>
              <div className="grid grid-cols-4 gap-2">
                {STORY_FILTERS.map((item) => (
                  <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} className="group/filter min-w-0 text-center">
                    <span className={`block rounded-2xl p-0.5 ring-2 transition group-hover/filter:-translate-y-0.5 ${filter === item.value ? "ring-violet-500" : "ring-transparent group-hover/filter:ring-violet-300"}`}>
                      <StoryMedia story={{ image: thumbnail, caption: "", filter: item.value }} className="h-20 w-full rounded-xl" />
                    </span>
                    <span className={`mt-1 block truncate text-[10px] font-bold ${filter === item.value ? "text-violet-600 dark:text-violet-300" : "text-slate-500 dark:text-slate-400"}`}>{item.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div>
            <label className={labelClass} htmlFor="story-caption">{design === "text" ? "Mensaje" : "Texto (opcional)"}</label>
            <textarea id="story-caption" rows={2} maxLength={140} value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="¿Qué está haciendo tu peludo?" className={`${inputClass} resize-none`} />
          </div>

          <div>
            <label className={labelClass} htmlFor="story-location">Sticker de ubicación (opcional)</label>
            <input id="story-location" maxLength={60} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Escribe un lugar" className={inputClass} />
            <div className="mt-2 flex flex-wrap gap-2">
              {PLACES.map((place) => (
                <button key={place} type="button" aria-pressed={location === place} onClick={() => setLocation((current) => (current === place ? "" : place))} className={chipClass(location === place)}>
                  {place}
                </button>
              ))}
            </div>
            {location.trim() ? <p className="mt-1.5 text-[11px] text-slate-400">Toca el sticker en la vista previa para moverlo.</p> : null}
          </div>

          <PillGroup label="¿Quién la ve?" value={audience} onChange={setAudience} choices={[{ value: "community", label: "Toda la comunidad" }, { value: "friends", label: "Solo mis amigos" }]} />

          <div>
            <p className={labelClass}>Canción de fondo (opcional)</p>
            <TrackPicker selected={track} onSelect={(next) => { setTrack(next); setPlaying(true); }} />
          </div>
        </div>
      </form>
    </CommunityModal>
  );
}
