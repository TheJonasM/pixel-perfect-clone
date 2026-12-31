import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ExternalLink, HeartPulse, IdCard, Megaphone, Radio, ShieldCheck, Siren, Users } from "lucide-react";
import { PetPhoto } from "@/components/PetPhoto";
import { GpsTab } from "@/components/pets/GpsTab";
import { GuardiansTab } from "@/components/pets/GuardiansTab";
import { HealthTab } from "@/components/pets/HealthTab";
import { IdentityTab } from "@/components/pets/IdentityTab";
import { CardLine, persist, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { activateRescue, getPetById, PETS_CHANGE_EVENT, resolveRescue } from "@/services/petsService";
import type { PetProfile } from "@/types/pets";

const TABS = [
  { value: "identidad", label: "Identidad y QR", icon: IdCard },
  { value: "salud", label: "Salud, Vacunas y Emergencia", icon: HeartPulse },
  { value: "guardianes", label: "Guardianes y Familia", icon: Users },
  { value: "gps", label: "GPS Live y Rescate", icon: Radio },
] as const;
type TabValue = (typeof TABS)[number]["value"];

export const Route = createFileRoute("/pets/$id")({
  validateSearch: (search: Record<string, unknown>): { tab?: TabValue } => {
    const tab = TABS.find((item) => item.value === search["tab"])?.value;
    return tab ? { tab } : {};
  },
  head: () => ({ meta: [{ title: "Ficha de mascota — PawFinds" }] }),
  component: PetDetailsPage,
});

const SIZE_LABEL = { pequeno: "Pequeño", mediano: "Mediano", grande: "Grande" };
const SPECIES_LABEL = { perro: "Perro", gato: "Gato", otro: "Otro" };
const PLAN_LABEL = { live_gps: "PawFinds Live", plus: "Plan Plus", free: "Plan Gratis" };

function PetDetailsPage() {
  const { id } = Route.useParams();
  const { tab = "identidad" } = Route.useSearch();
  const navigate = useNavigate();
  const [pet, setPet] = useState<PetProfile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");

  useEffect(() => {
    let active = true;
    const load = () => {
      void getPetById(id).then((result) => {
        if (!active) return;
        setPet(result ?? null);
        setStatus(result ? "ready" : "missing");
      }).catch((reason: unknown) => {
        console.error("No se pudo cargar la ficha de la mascota.", reason);
        if (active) setStatus("error");
      });
    };
    setStatus("loading");
    load();
    window.addEventListener(PETS_CHANGE_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      active = false;
      window.removeEventListener(PETS_CHANGE_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [id]);

  const selectTab = (value: TabValue) => {
    void navigate({ to: "/pets/$id", params: { id }, search: { tab: value }, resetScroll: false });
  };

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = TABS.findIndex((item) => item.value === tab);
    const next = TABS[(index + step + TABS.length) % TABS.length]!.value;
    selectTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const lost = pet?.status === "lost";

  return (
    <div className="mx-auto max-w-6xl pt-6 pb-10">
      <Link to="/pets" className="mb-4 inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/[0.05]">
        <ChevronLeft className="h-4 w-4" /> Volver a Mis mascotas
      </Link>

      {status !== "ready" || !pet || pet.id !== id ? (
        <div role={status === "loading" ? "status" : "alert"} className={`pf-bento-panel p-8 text-center text-sm text-slate-500 dark:text-slate-400`}>
          {status === "missing" ? "No encontramos esta mascota." : status === "error" ? "No se pudo cargar esta ficha. Intenta de nuevo." : "Cargando ficha…"}
        </div>
      ) : (
        <>
          <section className="pf-bento-panel p-5 sm:p-7">
            <CardLine />
            <div className="flex flex-col gap-5 sm:flex-row">
              <PetPhoto src={pet.photoUrl} alt={pet.name} className="h-64 w-full shrink-0 rounded-2xl object-cover sm:h-44 sm:w-44" />
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">{pet.name}</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {[SPECIES_LABEL[pet.species], pet.breed, pet.ageLabel, SIZE_LABEL[pet.size]].filter(Boolean).join(" · ")}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-violet-200/80 bg-violet-50 px-3 py-1.5 text-xs font-bold tabular-nums text-violet-700 dark:border-violet-300/15 dark:bg-violet-400/10 dark:text-violet-200">PawFinds ID · {pet.pawfindsId}</span>
                  <span role="status" className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${lost ? "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200"}`}>
                    <span aria-hidden="true" className="relative inline-flex h-2 w-2">
                      {lost ? <span className="gps-signal-ping absolute inset-0 rounded-full bg-[#F43F5E]" /> : null}
                      <span className={`relative h-2 w-2 rounded-full ${lost ? "bg-[#F43F5E]" : "bg-emerald-500"}`} />
                    </span>
                    {lost ? "Modo Rescate activo" : pet.status === "found" ? "Encontrada" : "En casa"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 px-3 py-1.5 text-xs font-bold text-slate-600 dark:border-white/10 dark:text-slate-300">
                    <ShieldCheck className="h-3.5 w-3.5" /> {PLAN_LABEL[pet.planTier]}
                  </span>
                </div>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {lost ? (
                    <>
                      <button type="button" onClick={() => void persist(() => resolveRescue(pet.id), `${pet.name} está a salvo.`)} className={primaryButtonClass}>
                        <ShieldCheck className="h-4 w-4" /> Marcar como a salvo
                      </button>
                      <a href={`/report?petId=${encodeURIComponent(pet.id)}`} className={secondaryButtonClass}>
                        <Megaphone className="h-4 w-4" /> Publicar en el Radar
                      </a>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void persist(() => activateRescue(pet.id), "Modo Rescate activado.").then((saved) => { if (saved) selectTab("gps"); })}
                      className={primaryButtonClass}
                    >
                      <Siren className="h-4 w-4" /> Activar Modo Rescate
                    </button>
                  )}
                  <a href={`/pet/${encodeURIComponent(pet.pawfindsId)}`} className={secondaryButtonClass}>
                    <ExternalLink className="h-4 w-4" /> Ver vista pública del QR
                  </a>
                </div>
              </div>
            </div>
          </section>

          <div role="tablist" aria-label="Secciones de la ficha" onKeyDown={onTabKey} className="my-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {TABS.map((item) => (
              <button
                key={item.value}
                id={`tab-${item.value}`}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                aria-controls="pet-tabpanel"
                tabIndex={tab === item.value ? 0 : -1}
                onClick={() => selectTab(item.value)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                  tab === item.value
                    ? "border-slate-900 bg-slate-900 text-white dark:border-violet-300/50 dark:bg-violet-500/25 dark:text-violet-100"
                    : "border-slate-200/90 bg-white/90 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-300"
                }`}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </button>
            ))}
          </div>

          <div id="pet-tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "identidad" ? <IdentityTab key={pet.id} pet={pet} /> : null}
            {tab === "salud" ? <HealthTab key={pet.id} pet={pet} /> : null}
            {tab === "guardianes" ? <GuardiansTab key={pet.id} pet={pet} /> : null}
            {tab === "gps" ? <GpsTab key={pet.id} pet={pet} /> : null}
          </div>
        </>
      )}
    </div>
  );
}
