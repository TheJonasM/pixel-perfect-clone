import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Camera, ChevronRight, ImagePlus, Info, PawPrint, ShieldCheck, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import demoPhoto from "@/assets/pet-1.jpg";
import { useSession } from "@/hooks/use-session";
import { createPet } from "@/services/petsService";
import type { PetSex, PetSize, PetSpecies } from "@/types/pets";
import { FormField, inputClass, labelClass, PillGroup, primaryButtonClass, secondaryButtonClass } from "./ui";

const initialForm = {
  name: "",
  species: "perro" as PetSpecies,
  size: "mediano" as PetSize,
  sex: "hembra" as PetSex,
  breed: "",
  ageLabel: "",
  colorAndMarks: "",
  photoUrl: "",
  secretVerificationMark: "",
  temperament: "",
  approachNotes: "",
};

/** Downscales uploads so the data URL fits comfortably in localStorage. */
async function readPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar la imagen.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function RegisterPetModal({ notice, onClose }: { notice?: string; onClose: () => void }) {
  const { user } = useSession();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const update = <K extends keyof typeof initialForm>(key: K, value: (typeof initialForm)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const onPhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("El archivo debe ser una imagen.");
      return;
    }
    try {
      update("photoUrl", await readPhoto(file));
      setPhotoError("");
    } catch (error) {
      console.error("No se pudo leer la imagen seleccionada.", error);
      setPhotoError("No se pudo leer la imagen seleccionada.");
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { temperament, approachNotes, photoUrl, ...identity } = form;
      const created = await createPet({
        ...identity,
        photoUrl: photoUrl || demoPhoto,
        ownerId: user?.uid ?? "demo-owner",
        emergency: {
          temperament,
          approachNotes,
          allergies: [],
          medications: [],
          medicalConditions: "",
          vetName: "",
          vetPhone: "",
          emergencyContactName: user?.displayName ?? "",
          emergencyContactPhone: user?.phone ?? "",
        },
      });
      toast.success(`${created.name} ya tiene su PawFinds ID ${created.pawfindsId}.`);
      onClose();
    } catch (error) {
      console.error("No se pudo registrar la mascota.", error);
      toast.error(error instanceof Error ? error.message : "No se pudo registrar la mascota.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-pet-title"
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.45)] dark:border-white/10 dark:bg-slate-900"
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-[2px] bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6]" />
        <header className="flex shrink-0 items-start gap-3 border-b border-slate-200/70 bg-gradient-to-br from-rose-50 via-white to-violet-50 px-5 py-4 dark:border-white/10 dark:from-rose-500/10 dark:via-slate-900 dark:to-violet-500/15 sm:px-6 sm:py-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-violet-600 shadow-md shadow-violet-500/10 dark:bg-white/[0.08] dark:text-violet-200"><PawPrint className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="register-pet-title" className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Registrar <span className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] bg-clip-text text-transparent">nueva mascota</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">Crea una ficha segura con su identidad y cuidados principales.</p>
          </div>
          <button type="button" aria-label="Cerrar modal" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200/90 bg-white/80 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="pf-thin-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {notice ? (
              <p role="status" className="flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 p-3 text-xs font-semibold text-violet-700 dark:border-violet-300/20 dark:bg-violet-400/10 dark:text-violet-200">
                <Info className="h-4 w-4 shrink-0" /> {notice}
              </p>
            ) : null}

            <div>
              <span className={labelClass}>Foto de tu mascota</span>
              <div className="group flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-slate-300/90 bg-slate-50/70 p-4 transition-colors duration-300 hover:border-violet-400 hover:bg-violet-50/60 dark:border-white/15 dark:bg-white/[0.025] dark:hover:border-violet-400/50 dark:hover:bg-violet-500/[0.07] sm:flex-row">
                {form.photoUrl ? (
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl">
                    <img src={form.photoUrl} alt="Vista previa de la mascota" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-110" />
                  </div>
                ) : (
                  <div className="relative grid h-24 w-24 shrink-0 place-items-center">
                    <span aria-hidden="true" className="absolute inset-1 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] opacity-0 blur-md transition duration-500 group-hover:opacity-40 motion-safe:group-hover:scale-110" />
                    <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-transparent transition duration-500 group-hover:border-violet-400/60 motion-safe:scale-75 motion-safe:group-hover:rotate-45 motion-safe:group-hover:scale-100 group-hover:border-t-rose-400" />
                    <span className="relative grid h-16 w-16 place-items-center rounded-2xl bg-white text-rose-500 shadow-md transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110 dark:bg-slate-800 dark:text-rose-300">
                      <Camera className="h-7 w-7" />
                    </span>
                  </div>
                )}
                <div className="min-w-0 text-center sm:text-left">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{form.photoUrl ? "Foto lista" : "Una foto clara de su rostro"}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Ayuda a reconocerla si alguna vez se pierde.</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <label className={`${secondaryButtonClass} cursor-pointer bg-white focus-within:ring-2 focus-within:ring-violet-500/40 motion-safe:hover:-translate-y-0.5 dark:bg-white/[0.04]`}>
                      <ImagePlus className="h-3.5 w-3.5" /> Subir foto
                      <input type="file" accept="image/*" onChange={(event) => void onPhotoChange(event)} className="hidden" />
                    </label>
                    <button type="button" onClick={() => { update("photoUrl", demoPhoto); setPhotoError(""); }} className={`${secondaryButtonClass} bg-white motion-safe:hover:-translate-y-0.5 dark:bg-white/[0.04]`}>
                      <Sparkles className="h-3.5 w-3.5" /> Usar foto de prueba
                    </button>
                  </div>
                </div>
              </div>
              {photoError ? <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-300">{photoError}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Nombre" htmlFor="pet-name">
                <input id="pet-name" required pattern=".*\S.*" maxLength={60} value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="Ej. Luna" className={inputClass} />
              </FormField>
              <PillGroup label="Especie" value={form.species} onChange={(value) => update("species", value)} choices={[
                { value: "perro", label: "Perro" }, { value: "gato", label: "Gato" }, { value: "otro", label: "Otro" },
              ]} />
              <PillGroup label="Tamaño" value={form.size} onChange={(value) => update("size", value)} choices={[
                { value: "pequeno", label: "Pequeño" }, { value: "mediano", label: "Mediano" }, { value: "grande", label: "Grande" },
              ]} />
              <PillGroup label="Sexo" value={form.sex} onChange={(value) => update("sex", value)} choices={[
                { value: "macho", label: "Macho" }, { value: "hembra", label: "Hembra" }, { value: "desconocido", label: "No sé" },
              ]} />
              <FormField label="Raza" htmlFor="pet-breed">
                <input id="pet-breed" value={form.breed} onChange={(event) => update("breed", event.target.value)} placeholder="Ej. Golden Retriever" className={inputClass} />
              </FormField>
              <FormField label="Edad aproximada" htmlFor="pet-age">
                <input id="pet-age" value={form.ageLabel} onChange={(event) => update("ageLabel", event.target.value)} placeholder="Ej. 3 años" className={inputClass} />
              </FormField>
            </div>
            <FormField label="Señas particulares" htmlFor="pet-marks">
              <textarea id="pet-marks" rows={2} value={form.colorAndMarks} onChange={(event) => update("colorAndMarks", event.target.value)} placeholder="Color, manchas u otras características visibles" className={`${inputClass} resize-none`} />
            </FormField>

            <div className="flex items-start gap-3 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-rose-50/90 to-violet-50/80 p-4 dark:border-violet-300/15 dark:from-rose-400/[0.07] dark:to-violet-400/[0.08]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/80 text-violet-600 shadow-sm dark:bg-white/[0.07] dark:text-violet-200"><ShieldCheck className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <label className="mb-1 block text-sm font-bold text-slate-800 dark:text-slate-100" htmlFor="pet-secret">Seña secreta anti-estafa (privada)</label>
                <p className="mb-3 text-xs leading-5 text-slate-600 dark:text-slate-300">Un detalle que solo tú conoces para confirmar que alguien realmente encontró a tu mascota. No aparecerá en el QR público.</p>
                <textarea id="pet-secret" rows={2} value={form.secretVerificationMark} onChange={(event) => update("secretVerificationMark", event.target.value)} placeholder="Ej. Tiene una manchita bajo la pata derecha" className={`${inputClass} resize-none`} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Temperamento y cuidados" htmlFor="pet-temperament">
                <textarea id="pet-temperament" rows={2} value={form.temperament} onChange={(event) => update("temperament", event.target.value)} placeholder="¿Cómo se comporta?" className={`${inputClass} resize-none`} />
              </FormField>
              <FormField label="Cómo acercarse" htmlFor="pet-approach">
                <textarea id="pet-approach" rows={2} value={form.approachNotes} onChange={(event) => update("approachNotes", event.target.value)} placeholder="Indicaciones para ayudarla" className={`${inputClass} resize-none`} />
              </FormField>
            </div>
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200/70 bg-white px-5 py-4 dark:border-white/10 dark:bg-slate-900 sm:px-6">
            <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancelar</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>
              {saving ? "Guardando…" : "Crear ficha y QR"} <ChevronRight className="h-4 w-4" />
            </button>
          </footer>
        </form>
      </section>
    </div>,
    document.body,
  );
}
