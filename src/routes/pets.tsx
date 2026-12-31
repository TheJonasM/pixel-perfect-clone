import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  CalendarDays,
  Check,
  ChevronRight,
  Dog,
  MapPin,
  Plus,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PetPhoto } from "@/components/PetPhoto";
import { RegisterPetModal } from "@/components/pets/RegisterPetModal";
import { CardLine, cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { downloadPetQrCard, generatePetQrDataUrl } from "@/lib/qrGenerator";
import { listPets, PETS_CHANGE_EVENT } from "@/services/petsService";
import type { PetProfile, PetSpecies } from "@/types/pets";

export const Route = createFileRoute("/pets")({
  head: () => ({ meta: [{ title: "Mis mascotas — PawFinds" }] }),
  component: PetsPage,
});

function SignalDot({ className = "" }: { className?: string }) {
  return (
    <span className={`relative inline-flex h-2.5 w-2.5 shrink-0 ${className}`} aria-hidden="true">
      <span className="gps-signal-ping absolute inset-0 rounded-full bg-emerald-400" />
      <span className="relative m-auto h-2 w-2 rounded-full bg-gradient-to-r from-emerald-400 to-violet-500 ring-2 ring-white/80 dark:ring-slate-900/80" />
    </span>
  );
}

function PortalModal({
  title,
  description,
  onClose,
  children,
  className = "",
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={`${cardClass} relative max-h-[90vh] w-full overflow-y-auto p-0 ${className}`}
      >
        <CardLine />
        <header className="relative px-5 pb-1 pt-5 sm:px-7 sm:pt-7">
          <h2 id={titleId} className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
          <p id={descriptionId} className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
          <button type="button" aria-label="Cerrar modal" onClick={onClose} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]">
            <X className="h-4 w-4" />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  );
}

function PetsPage() {
  const navigate = useNavigate();
  const isListPage = useRouterState({ select: (state) => state.location.pathname === "/pets" });
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [registerNotice, setRegisterNotice] = useState("");
  const [qrPet, setQrPet] = useState<PetProfile | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  const refreshPets = () => {
    void listPets().then((items) => {
      setPets(items);
      setLoadError("");
    }).catch((error: unknown) => {
      console.error("No se pudieron cargar las mascotas.", error);
      setLoadError("No se pudieron cargar tus mascotas. Intenta actualizar la página.");
    });
  };

  useEffect(() => {
    refreshPets();
    window.addEventListener(PETS_CHANGE_EVENT, refreshPets);
    return () => window.removeEventListener(PETS_CHANGE_EVENT, refreshPets);
  }, []);

  useEffect(() => {
    let active = true;
    if (!qrPet) {
      setQrDataUrl("");
      setQrError("");
      return;
    }
    setQrDataUrl("");
    setQrError("");
    void generatePetQrDataUrl(qrPet.pawfindsId).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl);
    }).catch((error: unknown) => {
      console.error("No se pudo generar el código QR.", error);
      if (active) setQrError("No se pudo generar el QR. Cierra y vuelve a abrir la ficha.");
    });
    return () => {
      active = false;
    };
  }, [qrPet]);

  const nextReminder = useMemo(() => pets
    .flatMap((pet) => pet.healthReminders
      .filter((reminder) => !reminder.completed)
      .map((reminder) => ({ petName: pet.name, ...reminder })))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0], [pets]);

  const activeQrCount = pets.filter((pet) => pet.qrPublicEnabled
    && pet.credentials.some((credential) => credential.type.startsWith("qr_") && credential.status === "active")).length;
  const liveGpsCount = pets.filter((pet) => pet.planTier === "live_gps" && pet.gpsDevice?.status === "online").length;

  const downloadQr = async () => {
    if (!qrPet) return;
    try {
      await downloadPetQrCard(qrPet);
    } catch (error) {
      console.error("No se pudo descargar la tarjeta QR.", error);
      toast.error(error instanceof Error ? error.message : "No se pudo descargar el QR.");
    }
  };

  const openRegister = (notice = "") => {
    setRegisterNotice(notice);
    setIsRegisterOpen(true);
  };

  const openPet = (id: string, tab?: "gps") => {
    void navigate({ to: "/pets/$id", params: { id }, search: tab ? { tab } : {} });
  };

  const openGpsAndCredentials = () => {
    const firstPet = pets[0];
    if (firstPet) openPet(firstPet.id, "gps");
    else openRegister("Primero crea la ficha de tu mascota para vincular una placa o un GPS.");
  };

  if (!isListPage) {
    return <AppShell><Outlet /></AppShell>;
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl pt-6 pb-10">
        <section className={`${cardClass} p-6 sm:p-8`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(244,63,94,0.12),rgba(139,92,246,0.09)_44%,transparent_72%)]" />
            <div className="absolute -right-4 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full border border-violet-400/10 sm:right-6 sm:h-64 sm:w-64" />
            <div className="absolute right-7 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full border border-rose-400/[0.09] sm:right-20 sm:h-48 sm:w-48" />
            <div className="absolute right-16 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full border border-violet-400/[0.08] sm:right-32 sm:h-32 sm:w-32" />
          </div>
          <CardLine />
          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-violet-50/80 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:border-violet-300/15 dark:bg-violet-400/10 dark:text-violet-200">
                <Sparkles className="h-3.5 w-3.5" /> Identidad y cuidado
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Mis <span className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] bg-clip-text text-transparent">mascotas</span>
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
                Sus fichas, cuidados y códigos de identidad, siempre a mano.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/65 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-950/25 dark:text-slate-300"><QrCode className="h-3.5 w-3.5 text-violet-500" /> QR único descargable</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/65 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-950/25 dark:text-slate-300"><ShieldCheck className="h-3.5 w-3.5 text-rose-500" /> Seña secreta anti-estafa</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/65 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-950/25 dark:text-slate-300"><Radio className="h-3.5 w-3.5 text-violet-500" /> Compatible con GPS Live</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-emerald-300/15 dark:bg-slate-950/25 dark:text-slate-300">
                <SignalDot /> {liveGpsCount} {liveGpsCount === 1 ? "collar en línea" : "collares en línea"}
              </span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => openRegister()} className={`${primaryButtonClass} shrink-0`}>
                  <Plus className="h-4 w-4" /> Registrar mascota
                </button>
                <button type="button" onClick={openGpsAndCredentials} className={`${secondaryButtonClass} shrink-0 border-slate-200/90 bg-white/80 hover:bg-white dark:border-white/10 dark:bg-slate-950/25 dark:hover:bg-slate-900/60`}>
                  <Radio className="h-4 w-4" /> Vincular placa o GPS
                </button>
              </div>
            </div>
          </div>
        </section>

        {loadError ? (
          <p role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-700 dark:border-rose-300/20 dark:bg-rose-400/10 dark:text-rose-200">
            {loadError}
          </p>
        ) : null}

        <section aria-label="Resumen de tus mascotas" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard icon={<Dog />} label="Mascotas registradas" value={pets.length.toString()} detail="En tu familia PawFinds" />
          <SummaryCard icon={<QrCode />} label="Códigos QR activos" value={activeQrCount.toString()} detail="Listos para escanear" />
          <SummaryCard icon={<Activity />} label="GPS Live conectados" value={liveGpsCount.toString()} detail="Dispositivos en línea" pulse={liveGpsCount > 0} />
          <SummaryCard
            icon={<CalendarDays />}
            label="Próximo recordatorio"
            value={nextReminder ? formatDate(nextReminder.dueDate) : "—"}
            detail={nextReminder ? `${nextReminder.title} · ${nextReminder.petName}` : "Sin cuidados pendientes"}
          />
        </section>

        <div className="mb-4 mt-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Tus compañeros</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Cada ficha mantiene su identidad y cuidados esenciales.</p>
          </div>
          <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">{pets.length} {pets.length === 1 ? "mascota" : "mascotas"}</span>
        </div>

        <section aria-label="Mascotas registradas" className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => (
            <PetCard key={pet.id} pet={pet} onShowQr={() => setQrPet(pet)} onNavigate={(tab) => openPet(pet.id, tab)} />
          ))}
          <button
            type="button"
            onClick={() => openRegister()}
            className="group relative flex min-h-80 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-slate-300/90 bg-white/45 p-6 text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:bg-white/75 hover:shadow-[0_20px_40px_-12px_rgba(15,23,42,0.12)] dark:border-white/15 dark:bg-slate-900/35 dark:hover:border-violet-400/30 dark:hover:bg-slate-900/65 dark:hover:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.45)]"
          >
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-violet-50 text-violet-600 transition-transform duration-300 group-hover:scale-105 dark:from-rose-400/10 dark:to-violet-400/10 dark:text-violet-200"><Plus className="h-6 w-6" /></span>
            <span className="font-bold tracking-tight text-slate-800 dark:text-white">Añadir otro compañero</span>
            <span className="max-w-[15rem] text-xs leading-5 text-slate-500 dark:text-slate-400">Crea su ficha, cuidados y QR de identidad.</span>
          </button>
        </section>
      </div>

      {isRegisterOpen ? <RegisterPetModal notice={registerNotice} onClose={() => setIsRegisterOpen(false)} /> : null}

      {qrPet ? (
        <PortalModal
          title={`Código QR de ${qrPet.name}`}
          description="Escanéalo para abrir su ficha pública de emergencia."
          onClose={() => setQrPet(null)}
          className="sm:max-w-md"
        >
          <div className="p-6 text-center sm:p-8">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-200"><QrCode className="h-6 w-6" /></span>
            {qrError ? (
              <p role="alert" className="mt-5 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-400/10 dark:text-rose-200">{qrError}</p>
            ) : qrDataUrl ? (
              <div className="relative mx-auto mt-5 h-56 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 dark:border-white/10">
                <img src={qrDataUrl} alt={`Código QR de ${qrPet.name}`} className="h-full w-full rounded-xl object-contain" />
                <span aria-hidden="true" className="qr-scan-beam pointer-events-none absolute inset-x-2 top-2 z-10 h-[2px] bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#8B5CF6] shadow-[0_0_10px_rgba(244,63,94,0.65)]" />
              </div>
            ) : (
              <div className="mx-auto mt-5 grid h-56 w-56 animate-pulse place-items-center rounded-2xl bg-slate-100 dark:bg-white/[0.06]" aria-label="Generando código QR" />
            )}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold tabular-nums text-slate-700 dark:bg-white/[0.07] dark:text-slate-200">PawFinds ID · {qrPet.pawfindsId}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${qrPet.qrPublicEnabled ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200" : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"}`}>
                {qrPet.qrPublicEnabled ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                {qrPet.qrPublicEnabled ? "QR activo" : "QR desactivado"}
              </span>
            </div>
            <button type="button" disabled={!qrDataUrl} onClick={() => void downloadQr()} className={`${primaryButtonClass} mt-5 w-full`}>Descargar QR (PNG)</button>
          </div>
        </PortalModal>
      ) : null}
    </AppShell>
  );
}

function SummaryCard({ icon, label, value, detail, pulse = false }: { icon: ReactNode; label: string; value: string; detail: string; pulse?: boolean }) {
  return (
    <article className={`${cardClass} p-4`}>
      <CardLine />
      <div className="flex items-start gap-3">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-violet-50 text-violet-600 dark:from-rose-400/10 dark:to-violet-400/10 dark:text-violet-200">
          {icon}
          {pulse ? <SignalDot className="absolute -right-0.5 -top-0.5" /> : null}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-0.5 truncate text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">{value}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{detail}</p>
        </div>
      </div>
    </article>
  );
}

function PetCard({ pet, onShowQr, onNavigate }: { pet: PetProfile; onShowQr: () => void; onNavigate: (tab?: "gps") => void }) {
  const activeReminder = pet.healthReminders.find((reminder) => !reminder.completed);
  const qrActive = pet.qrPublicEnabled && pet.credentials.some((credential) => credential.type.startsWith("qr_") && credential.status === "active");
  const gpsOnline = pet.gpsDevice?.status === "online";
  const zoneLabel = pet.gpsDevice?.safeZone.enabled ? pet.gpsDevice.safeZone.name : "Ubicación no vinculada";
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.08)] ring-1 ring-inset ring-white/80 transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300/70 hover:shadow-[0_20px_40px_-12px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-slate-900/90 dark:ring-white/[0.04] dark:hover:border-violet-400/30 dark:hover:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.55)]">
      <div className="relative h-52 w-full overflow-hidden">
        <PetPhoto src={pet.photoUrl} alt={pet.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-slate-950/10" />
        <CardLine />
        <span className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md ${pet.status === "lost" ? "bg-rose-500/90 text-white" : pet.status === "found" ? "bg-sky-500/90 text-white" : "bg-emerald-500/90 text-white"}`}>
          {pet.status === "safe" ? <Check className="h-3 w-3" /> : null}
          {pet.status === "lost" ? "Perdida" : pet.status === "found" ? "Encontrada" : "En casa"}
        </span>
        <span className={`absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md ${pet.planTier === "live_gps" ? "bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white" : "border border-white/40 bg-white/75 text-slate-700 dark:border-white/10 dark:bg-slate-950/55 dark:text-slate-100"}`}>
          {pet.planTier === "live_gps" ? <><SignalDot className="[&_span:last-child]:ring-0" /> PawFinds Live</> : pet.planTier === "plus" ? "Plan Plus" : "Plan Gratis"}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 text-xl font-bold tracking-tight text-slate-900 dark:text-white">{pet.name}</h3>
            <span className="shrink-0 rounded-full border border-violet-200/80 bg-violet-50/70 px-2.5 py-1 text-[11px] font-bold tabular-nums text-violet-700 dark:border-violet-300/15 dark:bg-violet-400/[0.08] dark:text-violet-200">{pet.pawfindsId}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{pet.breed || speciesLabel(pet.species)}{pet.breed ? ` · ${speciesLabel(pet.species)}` : ""}{pet.ageLabel ? ` · ${pet.ageLabel}` : ""}</p>
          <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
            <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-violet-500" /><span className="min-w-0 flex-1 truncate">{zoneLabel}</span>
              {pet.gpsDevice ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                  {gpsOnline ? <SignalDot /> : <Activity className="h-3.5 w-3.5 text-slate-400" />}
                  {pet.gpsDevice.batteryPct}%
                </span>
              ) : <span className="shrink-0 text-[11px] text-slate-400">Sin GPS</span>}
            </p>
            <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <CalendarDays className="h-4 w-4 shrink-0 text-rose-500" />
              <span className="min-w-0 truncate">{activeReminder ? `${activeReminder.title} · ${formatDate(activeReminder.dueDate)}` : "Sin recordatorios próximos"}</span>
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onShowQr} className={`${secondaryButtonClass} w-full px-3 text-xs`}><QrCode className="h-3.5 w-3.5" /> Ver QR</button>
            <button type="button" onClick={() => onNavigate("gps")} className={`${secondaryButtonClass} w-full px-3 text-xs`}><Radio className="h-3.5 w-3.5" /> GPS / Placa</button>
          </div>
          <button type="button" onClick={() => onNavigate()} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
            Ver ficha y monitoreo <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" }).format(date);
}

function speciesLabel(species: PetSpecies): string {
  return species === "perro" ? "Perro" : species === "gato" ? "Gato" : "Otro";
}
