import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowLeft, CheckCircle2, ChevronDown, Crosshair, Hand, HeartPulse, MapPin, Phone, Pill, Send, ShieldCheck, Smile, Stethoscope, TriangleAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PetPhoto } from "@/components/PetPhoto";
import { FormField, inputClass, persist, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { getPetByPawfindsId, reportSighting } from "@/services/petsService";
import type { PetProfile } from "@/types/pets";

export const Route = createFileRoute("/pet/$pawfindsId")({
  head: () => ({ meta: [{ title: "Pasaporte de rescate — PawFinds" }] }),
  component: PublicPetPage,
});

const SPECIES_LABEL = { perro: "Perro", gato: "Gato", otro: "Otro" };

function PublicPetPage() {
  const { pawfindsId } = Route.useParams();
  const [pet, setPet] = useState<PetProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.length > 1) window.history.back();
    else void navigate({ to: "/pets" });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getPetByPawfindsId(pawfindsId).then((result) => {
      if (active) setPet(result ?? null);
    }).catch((error: unknown) => {
      console.error("No se pudo abrir la ficha pública de la mascota.", error);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [pawfindsId]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4 pb-10">
        <button type="button" onClick={goBack} className="inline-flex items-center gap-2 rounded-full border bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-md transition motion-safe:hover:-translate-x-0.5 dark:bg-slate-900/85 dark:text-slate-200">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        {!loading && pet?.qrPublicEnabled ? (
          <Passport key={pet.id} pet={pet} />
        ) : (
          <section className="pf-bento-panel pf-card-accent p-8 text-center">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? "Cargando pasaporte…" : pet ? "Esta ficha no está disponible públicamente" : "No encontramos esta ficha"}
            </h1>
            {loading ? null : <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Verifica el código QR o contacta con quien te compartió el enlace.</p>}
          </section>
        )}
      </div>
    </AppShell>
  );
}

function Passport({ pet }: { pet: PetProfile }) {
  // Passport only renders after the client-side load, so window is available.
  const [vetOpen, setVetOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const reportRef = useRef<HTMLElement>(null);
  const { emergency } = pet;
  const urgent = pet.qrEmergencyMode || pet.status === "lost";

  const focusReport = () => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reportRef.current?.focus({ preventScroll: true });
    reportRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };

  const medical = [
    { label: "Alergias", value: emergency.allergies.join(", "), icon: TriangleAlert, tone: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-200" },
    { label: "Medicamentos", value: emergency.medications.join(", "), icon: Pill, tone: "bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-200" },
    { label: "Condiciones", value: emergency.medicalConditions, icon: Activity, tone: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-200" },
    { label: "Temperamento", value: emergency.temperament, icon: Smile, tone: "bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-200" },
    { label: "Cómo acercarse", value: emergency.approachNotes, icon: Hand, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-200" },
    { label: "Veterinario", value: emergency.vetName, icon: Stethoscope, tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-200" },
  ];

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <article className="pf-card-floating pf-card-accent group min-w-0 border-fuchsia-200/70 dark:border-fuchsia-400/20 lg:col-span-5">
          {urgent ? (
            <p role="alert" className="flex items-center justify-center gap-3 bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-4 py-3 text-center text-xs font-extrabold tracking-wide text-white">
              <span aria-hidden="true" className="relative inline-flex h-2.5 w-2.5 shrink-0">
                <span className="gps-signal-ping absolute inset-0 rounded-full bg-white" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              EMERGENCIA ACTIVA · SU FAMILIA LA ESTÁ BUSCANDO
            </p>
          ) : (
            <p className="flex items-center justify-center gap-2 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4" /> {pet.status === "found" ? "Encontrada y protegida" : "En casa y protegida"}
            </p>
          )}
          <div className="overflow-hidden">
            <PetPhoto src={pet.photoUrl} alt={pet.name} className="h-72 w-full object-cover sm:h-96 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]" />
          </div>
          <div className="p-5 sm:p-6">
            <p className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-200"><ShieldCheck className="h-4 w-4" /> Pasaporte de Rescate PawFinds</p>
            <h1 className="mt-2 break-words text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">{pet.name}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{[SPECIES_LABEL[pet.species], pet.breed, pet.ageLabel].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 inline-flex rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold tabular-nums text-violet-700 dark:bg-violet-400/10 dark:text-violet-200">PawFinds ID · {pet.pawfindsId}</p>
            {pet.colorAndMarks ? <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">{pet.colorAndMarks}</p> : null}

            <div className="mt-5 grid gap-3">
              {emergency.emergencyContactPhone ? (
                <a href={`tel:${emergency.emergencyContactPhone}`} className={`${primaryButtonClass} min-h-14 text-center`}>
                  <Phone className="h-5 w-5 shrink-0" /> Contactar a la familia de forma segura
                </a>
              ) : null}
              <button type="button" aria-controls="sighting-panel" onClick={focusReport} className={`${secondaryButtonClass} min-h-12`}>
                <MapPin className="h-4 w-4 shrink-0" /> Reportar que la encontré / Enviar mi ubicación
              </button>
            </div>
          </div>
        </article>

        <div className="min-w-0 space-y-5 lg:col-span-7">
          <section className="pf-bento-panel p-5 sm:p-6">
            <button type="button" aria-expanded={vetOpen} aria-controls="vet-mode" onClick={() => setVetOpen((value) => !value)} className="flex w-full items-center gap-3 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-200"><HeartPulse className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-slate-900 dark:text-white">Modo Emergencia Veterinaria</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Para clínicas: alergias, medicamentos y trato seguro</span>
              </span>
              <ChevronDown className={`h-5 w-5 shrink-0 motion-safe:transition-transform ${vetOpen ? "rotate-180" : ""}`} />
            </button>
            {vetOpen ? (
              <div id="vet-mode" className="mt-4 space-y-3">
                <dl className="grid gap-2 sm:grid-cols-2">
                  {medical.map((item) => (
                    <div key={item.label} className="flex min-w-0 gap-3 rounded-2xl border border-slate-200/80 p-3 dark:border-white/10">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.tone}`}><item.icon aria-hidden="true" className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500 dark:text-slate-400">{item.label}</dt>
                        <dd className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-white">{item.value || "Sin registro"}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
                {emergency.vetPhone ? (
                  <a href={`tel:${emergency.vetPhone}`} className={`${secondaryButtonClass} w-full`}><Stethoscope className="h-4 w-4" /> Llamar a la clínica · {emergency.vetPhone}</a>
                ) : null}
              </div>
            ) : null}
          </section>

          <section id="sighting-panel" ref={reportRef} tabIndex={-1} aria-labelledby="sighting-title" className="pf-bento-panel scroll-mt-20 p-5 sm:p-6">
            <h2 id="sighting-title" className="flex items-center gap-2 font-bold text-slate-900 dark:text-white"><MapPin className="h-5 w-5 text-violet-500" /> Reportar avistamiento rápido</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Comparte tu ubicación o escribe dónde la viste.</p>
            <SightingForm pet={pet} />
          </section>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">Por privacidad, esta ficha nunca muestra la dirección de casa ni la Seña Secreta Anti-Estafa.</p>
    </>
  );
}

function SightingForm({ pet }: { pet: PetProfile }) {
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number }>();
  const [placeText, setPlaceText] = useState("");
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const locate = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Tu navegador no ofrece ubicación. Escribe el lugar.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError("No pudimos obtener tu ubicación. Escribe el lugar.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!coordinates && !placeText.trim()) {
      setLocationError("Comparte tu ubicación o escribe dónde la viste.");
      return;
    }
    setSending(true);
    const saved = await persist(() => reportSighting(pet.id, { placeText, note, phone, ...(coordinates ? { coordinates } : {}) }));
    setSending(false);
    setSent(saved);
  };

  if (sent) {
    return (
      <div role="status" className="mt-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900 dark:bg-emerald-400/10 dark:text-emerald-100">
        <CheckCircle2 className="h-6 w-6 shrink-0" />
        <div>
          <p className="font-bold">Reporte guardado. Gracias por ayudar.</p>
          <p className="mt-1 text-sm">Quedó registrado en la actividad de {pet.name}. Si puedes, llama también a su familia.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-4 space-y-3">
      <button type="button" onClick={locate} disabled={locating} className={`${secondaryButtonClass} w-full bg-white dark:bg-slate-900`}>
        <Crosshair className="h-4 w-4" /> {locating ? "Buscando ubicación…" : coordinates ? "Actualizar mi ubicación" : "Usar mi ubicación actual"}
      </button>
      {coordinates ? <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Ubicación capturada: {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}</p> : null}
      <FormField label={coordinates ? "Referencia del lugar (opcional)" : "¿Dónde la viste?"} htmlFor="sighting-place">
        <input id="sighting-place" value={placeText} maxLength={140} onChange={(event) => setPlaceText(event.target.value)} placeholder="Ej. Parque principal, junto a la fuente" className={inputClass} />
      </FormField>
      <FormField label="Nota (opcional)" htmlFor="sighting-note">
        <textarea id="sighting-note" value={note} maxLength={300} rows={2} onChange={(event) => setNote(event.target.value)} placeholder="Cómo está, hacia dónde va, si está contigo" className={`${inputClass} resize-none`} />
      </FormField>
      <FormField label="Tu teléfono (opcional)" htmlFor="sighting-phone">
        <input id="sighting-phone" type="tel" value={phone} maxLength={30} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
      </FormField>
      {locationError ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{locationError}</p> : null}
      <button type="submit" disabled={sending} className={`${primaryButtonClass} w-full`}>
        <Send className="h-4 w-4" /> {sending ? "Enviando…" : "Enviar reporte"}
      </button>
    </form>
  );
}
