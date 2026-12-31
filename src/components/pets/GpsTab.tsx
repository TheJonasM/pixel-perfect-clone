import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Battery, Check, Clock, Compass, Copy, Fingerprint, Headset, Lock, MapPin, QrCode, Radar, Radio, Search, ShieldAlert, ShieldCheck, Signal, Siren, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useTerritory } from "@/contexts/TerritoryContext";
import { activateRescue, addCredential, addSearchedZone, linkGpsDevice, simulateZoneExit, updatePet } from "@/services/petsService";
import type { ActiveRescue, PetCredential, PetGpsDevice, PetProfile } from "@/types/pets";
import { PetGpsMap } from "./PetGpsMap";
import { Card, FormField, inputClass, persist, PillGroup, primaryButtonClass, secondaryButtonClass } from "./ui";

const STAGES: { value: ActiveRescue["stage"]; label: string }[] = [
  { value: "signal_received", label: "Señal recibida" },
  { value: "operator_assigned", label: "Operador asignado" },
  { value: "network_alerted", label: "Red local alertada" },
  { value: "active_search", label: "Búsqueda activa" },
  { value: "reunited", label: "En casa" },
];

const PHYSICAL_TYPES: { value: Exclude<PetCredential["type"], "qr_digital">; label: string }[] = [
  { value: "qr_tag", label: "Placa QR" },
  { value: "nfc_tag", label: "Placa NFC" },
  { value: "microchip", label: "Microchip" },
];

const CREDENTIAL_STATUS: Record<PetCredential["status"], string> = { active: "Activo", lost: "Perdido", replaced: "Reemplazado" };
const SIGNAL = { alta: "Alta", media: "Media", baja: "Baja" };
const SIGNAL_BARS = { alta: 4, media: 3, baja: 1 };

const FREE_RESCUE_FEATURES = [
  { icon: QrCode, title: "Pasaporte QR en emergencia", detail: "Quien escanee el código ve la ficha pública y puede reportar un avistamiento." },
  { icon: Compass, title: "Rastro Detective", detail: "Radio probable y consejos de búsqueda según la especie y el temperamento." },
  { icon: Search, title: "Búsqueda Colaborativa", detail: "Con el Modo Rescate activo, marca los sectores que ya revisaron." },
];

function detectiveNotes(pet: PetProfile): { radius: string; tips: string[] } {
  const skittish = /asust|miedo|t[ií]mid|nervios|descon/i.test(pet.emergency.temperament);
  if (pet.species === "gato") {
    return {
      radius: skittish ? "50 a 150 m" : "100 a 300 m",
      tips: [
        "Revisa bajo carros, escaleras, techos y arbustos cercanos.",
        "Busca de noche con linterna, cuando hay menos ruido.",
        skittish ? "No lo persigas: deja su arenera o una cobija con tu olor y espera en silencio." : "Llámalo con voz suave y agita su comida favorita.",
      ],
    };
  }
  if (pet.species === "perro") {
    return {
      radius: skittish ? "1 a 3 km" : "500 m a 1,5 km",
      tips: [
        "Recorre sus rutas de paseo, parques y fuentes de agua.",
        skittish ? "Evita gritar o correr hacia él; agáchate de lado y ofrécele comida." : "Pregunta en tiendas y porterías: es probable que se acerque a las personas.",
        "Sal temprano en la mañana y al atardecer.",
      ],
    };
  }
  return {
    radius: "50 a 200 m",
    tips: [
      "Revisa rincones oscuros, cálidos y estrechos cerca de casa.",
      "Deja alimento y agua junto al punto de salida.",
      "Avisa a los vecinos inmediatos para que no lo ahuyenten.",
    ],
  };
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = Math.PI / 180;
  const h = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(h)));
}

function ZoneBadge({ gps }: { gps: PetGpsDevice | undefined }) {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold tracking-wide tabular-nums";
  if (!gps || !gps.safeZone.enabled) {
    return <span className={`${base} border-white/15 bg-white/5 text-slate-300`}><MapPin className="h-3.5 w-3.5" /> {gps ? "GEOCERCA APAGADA" : "SIN COLLAR"}</span>;
  }
  const { centerLat, centerLng, radiusMeters } = gps.safeZone;
  const distance = distanceMeters(centerLat, centerLng, gps.lastLat, gps.lastLng);
  return distance > radiusMeters ? (
    <span className={`${base} border-rose-400/50 bg-rose-500/20 text-rose-200 motion-safe:animate-pulse`}><TriangleAlert className="h-3.5 w-3.5" /> FUERA DE ZONA · {distance} m</span>
  ) : (
    <span className={`${base} border-emerald-400/40 bg-emerald-500/15 text-emerald-200`}><ShieldCheck className="h-3.5 w-3.5" /> EN ZONA SEGURA</span>
  );
}

function RescueBar({ startedAt, gps }: { startedAt: string; gps: PetGpsDevice | undefined }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const total = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60].map((part) => String(part).padStart(2, "0"));

  return (
    <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-rose-500/35 bg-gradient-to-r from-[#14192D] via-[#1E1B4B] to-[#14192D] px-5 py-4 text-white shadow-[0_18px_40px_-14px_rgba(244,63,94,0.35)] xl:flex-row xl:items-center xl:justify-between">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500" />
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-rose-400/30">
          <span className="gps-signal-ping absolute h-4 w-4 rounded-full border-2 border-rose-400" />
          <span className="h-3 w-3 rounded-full bg-[#F43F5E] shadow-[0_0_14px_#F43F5E]" />
        </span>
        <div className="min-w-0">
          <p role="status" className="text-sm font-extrabold tracking-wide">OPERACIÓN RESCATE EN VIVO</p>
          <p className="break-all font-mono text-[11px] text-slate-400">{gps ? `Seguimiento satelital · Collar ${gps.serialOrImei}` : "Sin collar vinculado"}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div role="timer" aria-label={`Tiempo activo: ${parts.join(":")}`}>
          <p aria-hidden="true" className="mb-1 text-[9px] font-bold tracking-[0.2em] text-slate-400">TIEMPO ACTIVO</p>
          <p aria-hidden="true" className="flex items-center gap-1 font-mono text-2xl font-bold tabular-nums">
            {parts.map((part, index) => (
              <Fragment key={index}>
                {index ? <span className="text-rose-400">:</span> : null}
                <span className="rounded-xl border border-white/10 bg-white/[0.07] px-2.5 py-1">{part}</span>
              </Fragment>
            ))}
          </p>
        </div>
        <ZoneBadge gps={gps} />
      </div>
    </div>
  );
}

const hudModuleClass = "rounded-2xl border border-violet-200/70 bg-violet-50/60 p-3 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.05]";
const hudLabelClass = "flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400";
const hudValueClass = "mt-1.5 flex items-center gap-2 text-sm font-bold tabular-nums text-slate-900 dark:text-white";

function TelemetryStrip({ gps }: { gps: PetGpsDevice }) {
  const battery = Math.min(100, Math.max(0, gps.batteryPct));
  const batteryColor = battery > 50 ? "bg-emerald-500" : battery > 20 ? "bg-amber-500" : "bg-rose-500";
  const bars = SIGNAL_BARS[gps.signalStrength];
  const seen = new Date(gps.lastSeenAt);

  return (
    <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
      <div className={hudModuleClass}>
        <dt className={hudLabelClass}><Battery className="h-4 w-4" />Batería</dt>
        <dd className={hudValueClass}>
          {battery}%
          <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <span className={`block h-full rounded-full ${batteryColor}`} style={{ width: `${battery}%` }} />
          </span>
        </dd>
      </div>
      <div className={hudModuleClass}>
        <dt className={hudLabelClass}><Signal className="h-4 w-4" />Señal</dt>
        <dd className={hudValueClass}>
          <span aria-hidden="true" className="flex h-4 items-end gap-0.5">
            {[1, 2, 3, 4].map((level) => (
              <span key={level} className={`w-1 rounded-sm ${level <= bars ? "pf-signal-bar bg-violet-500" : "bg-slate-300 dark:bg-white/15"}`} style={{ height: `${level * 25}%`, animationDelay: `${level * 0.15}s` }} />
            ))}
          </span>
          {SIGNAL[gps.signalStrength]}
        </dd>
      </div>
      <div className={hudModuleClass}>
        <dt className={hudLabelClass}><Clock className="h-4 w-4" />Última actualización</dt>
        <dd className={`${hudValueClass} whitespace-nowrap`} title={seen.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}>
          <span aria-hidden="true" className="relative inline-flex h-2 w-2 shrink-0">
            <span className="gps-signal-ping absolute inset-0 rounded-full bg-emerald-500" />
            <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          {seen.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
        </dd>
      </div>
    </dl>
  );
}

function CommunityAlertBanner({ pawfindsId }: { pawfindsId: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/pet/${encodeURIComponent(pawfindsId)}`);
      setCopied(true);
    } catch (error) {
      console.error("No se pudo copiar el enlace del Pasaporte QR.", error);
      toast.error("No se pudo copiar el enlace.");
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-rose-400/40 bg-gradient-to-r from-rose-500/12 via-fuchsia-500/10 to-violet-500/12 px-5 py-4 backdrop-blur-md dark:border-rose-500/35 dark:from-rose-500/20 dark:via-fuchsia-500/15 dark:to-violet-500/20 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="relative grid h-11 w-11 shrink-0 place-items-center">
          <span className="gps-signal-ping absolute inset-2 rounded-full bg-rose-500/40" />
          <span className="relative grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-violet-500 text-white"><ShieldAlert className="h-5 w-5" /></span>
        </span>
        <div className="min-w-0">
          <p role="status" className="text-sm font-extrabold tracking-wide text-slate-900 dark:text-white">ALERTA COMUNITARIA ACTIVA</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">Pasaporte QR en modo emergencia · Búsqueda vecinal sin GPS</p>
        </div>
      </div>
      <button type="button" onClick={() => void copyLink()} className={`${primaryButtonClass} shrink-0`}>
        {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
        <span aria-live="polite">{copied ? "Enlace copiado" : "Copiar enlace QR"}</span>
      </button>
    </div>
  );
}

const QUICK_PLAN_STEPS = [
  "Avisar a vecinos, portería y grupos locales",
  "Compartir el enlace del Pasaporte QR por WhatsApp",
  "Dejar prenda, arenera o cobija con su olor cerca de casa",
];

function QuickPlan() {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (step: string) => setDone((current) => current.includes(step) ? current.filter((item) => item !== step) : [...current, step]);

  return (
    <section className="pf-bento-panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Plan rápido (primeras 2 horas)</h3>
        <span role="status" className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold tabular-nums text-violet-700 dark:bg-violet-400/10 dark:text-violet-200">{done.length}/{QUICK_PLAN_STEPS.length}</span>
      </div>
      <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] transition-all duration-300" style={{ width: `${(done.length / QUICK_PLAN_STEPS.length) * 100}%` }} />
      </div>
      <ul className="mt-3 space-y-2">
        {QUICK_PLAN_STEPS.map((step) => {
          const checked = done.includes(step);
          return (
            <li key={step}>
              <button type="button" aria-pressed={checked} onClick={() => toggle(step)} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 px-3 py-2.5 text-left text-xs transition hover:border-violet-300 hover:bg-violet-50/60 dark:border-white/10 dark:hover:border-violet-400/40 dark:hover:bg-white/[0.05]">
                <span aria-hidden="true" className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${checked ? "bg-gradient-to-br from-rose-500 to-violet-500 text-white" : "border-2 border-slate-300 dark:border-white/20"}`}>
                  {checked ? <Check className="h-3 w-3" /> : null}
                </span>
                <span className={checked ? "text-slate-400 line-through" : "font-medium text-slate-700 dark:text-slate-200"}>{step}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const LIVE_BENEFITS = ["Operador humano asignado", "Rastreo satelital + Zona Segura", "Coordinación con veterinarias"];

function LockedRescueCenter({ onUnlock }: { onUnlock: () => void }) {
  return (
    <section className="pf-bento-panel pf-card-accent relative min-w-0 overflow-hidden p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-white"><Radar className="h-5 w-5 text-violet-500" /> Central de Rescate PawFinds</h2>
      <div className="grid [&>*]:[grid-area:1/1]">
        <ol aria-hidden="true" className="pointer-events-none flex select-none flex-col justify-around opacity-45 blur-[3px]">
          {STAGES.filter((stage) => ["operator_assigned", "network_alerted", "active_search"].includes(stage.value)).map((stage) => (
            <li key={stage.value} className="flex items-center gap-3 rounded-2xl border border-violet-300 bg-violet-50 p-3 dark:border-white/15 dark:bg-white/[0.06]">
              <span className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-rose-500 to-violet-500" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">{stage.label}</span>
            </li>
          ))}
        </ol>
        <div className="relative m-2 self-center rounded-2xl border border-violet-300/60 bg-white/88 p-5 text-center shadow-lg backdrop-blur-md dark:border-violet-500/35 dark:bg-slate-900/88">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] text-white shadow-[0_0_24px_rgba(139,92,246,0.55)]"><Lock aria-hidden="true" className="h-5 w-5" /></span>
          <p className="mt-3 inline-block rounded-full border border-violet-200/80 bg-violet-50 px-3 py-1 text-[11px] font-bold text-violet-700 dark:border-violet-300/15 dark:bg-violet-400/10 dark:text-violet-200">Exclusivo PawFinds Live</p>
          <h3 className="mt-2 text-base font-bold tracking-tight text-slate-900 dark:text-white">Desbloquea la Central de Rescate 24/7</h3>
          <ul className="mx-auto mt-3 w-fit space-y-1.5 text-left text-xs text-slate-600 dark:text-slate-300">
            {LIVE_BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2"><Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-500" />{benefit}</li>
            ))}
          </ul>
          <button type="button" onClick={onUnlock} className={`${primaryButtonClass} mt-4`}>Vincular collar y desbloquear</button>
        </div>
      </div>
    </section>
  );
}

export function GpsTab({ pet }: { pet: PetProfile }) {
  const { territory } = useTerritory();
  const gps = pet.gpsDevice;
  const [collar, setCollar] = useState({ serial: "", provider: "PawFinds" });
  const [credential, setCredential] = useState({ type: "qr_tag" as (typeof PHYSICAL_TYPES)[number]["value"], code: "" });
  const [sector, setSector] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [simulationRun, setSimulationRun] = useState(0);
  const serialRef = useRef<HTMLInputElement>(null);

  const simulateExit = async () => {
    if (await persist(() => simulateZoneExit(pet.id), "Salida de zona segura simulada.")) setSimulationRun((run) => run + 1);
  };

  const updateGps = (changes: Partial<PetGpsDevice>) => {
    if (gps) void persist(() => updatePet(pet.id, { gpsDevice: { ...gps, ...changes } }));
  };
  const updateZone = (changes: Partial<PetGpsDevice["safeZone"]>) => {
    if (gps) updateGps({ safeZone: { ...gps.safeZone, ...changes } });
  };

  const linkCollar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { lat, lng } = territory.center;
    void persist(async () => {
      await linkGpsDevice(pet.id, {
        provider: collar.provider.trim(),
        model: "Collar GPS",
        serialOrImei: collar.serial.trim(),
        status: "online",
        mode: pet.status === "lost" ? "rescue_live" : "saver",
        batteryPct: 100,
        signalStrength: "alta",
        lastLat: lat,
        lastLng: lng,
        lastSeenAt: new Date().toISOString(),
        safeZone: { enabled: true, name: "Casa", centerLat: lat, centerLng: lng, radiusMeters: 150 },
      });
      await updatePet(pet.id, { planTier: "live_gps" });
    }, "Collar GPS vinculado (datos de demostración).");
  };

  const focusCollarForm = () => {
    const input = serialRef.current;
    if (!input) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    input.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    input.focus({ preventScroll: true });
  };

  const activateCredential = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = credential.code.trim().toUpperCase();
    if (pet.credentials.some((item) => item.code.toUpperCase() === code)) {
      toast.error("Ese código ya está registrado en esta mascota.");
      return;
    }
    const label = PHYSICAL_TYPES.find((type) => type.value === credential.type)!.label;
    const saved = await persist(() => addCredential(pet.id, { type: credential.type, code, label, status: "active" }), `${label} activado.`);
    if (saved) setCredential((current) => ({ ...current, code: "" }));
  };

  const markSector = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const owner = pet.guardians.find((guardian) => guardian.status === "ACTIVE")?.name ?? "Familia";
    if (await persist(() => addSearchedZone(pet.id, sector, owner))) setSector("");
  };

  const rescue = pet.status === "lost" ? pet.activeRescue : undefined;
  const stageIndex = STAGES.findIndex((stage) => stage.value === rescue?.stage);
  const notes = detectiveNotes(pet);

  return (
    <div className="space-y-5">
      {gps ? (
        rescue ? <RescueBar startedAt={rescue.startedAt} gps={gps} /> : null
      ) : pet.status === "lost" ? (
        <CommunityAlertBanner pawfindsId={pet.pawfindsId} />
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className={`min-w-0 ${expanded ? "lg:col-span-12" : gps ? "pf-thin-scroll lg:sticky lg:top-20 lg:col-span-7 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto" : "lg:col-span-6"}`}>
          {gps ? (
            <Card title="Mapa Comando" description={`Mapa privado · ${gps.provider} ${gps.serialOrImei}`} icon={<Radio className="h-5 w-5" />}>
              <PetGpsMap gps={gps} photoUrl={pet.photoUrl} name={pet.name} rescue={Boolean(rescue)} simulationRun={simulationRun} expanded={expanded} onToggleExpanded={() => setExpanded((value) => !value)} />
              <TelemetryStrip gps={gps} />
              <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-200/70 pt-4 dark:border-white/10">
                <PillGroup label={`Zona Segura (actual: ${gps.safeZone.radiusMeters} m)`} value={gps.safeZone.radiusMeters} onChange={(radiusMeters) => updateZone({ radiusMeters })} choices={[50, 150, 300, 500].map((value) => ({ value, label: `${value} m` }))} />
                <PillGroup label="Modo del collar" value={gps.mode} onChange={(mode) => updateGps({ mode })} choices={[{ value: "saver", label: "Ahorro" }, { value: "rescue_live", label: "Rescate en Vivo" }]} />
                <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Geocerca
                  <Switch checked={gps.safeZone.enabled} onCheckedChange={(enabled) => updateZone({ enabled })} />
                </label>
              </div>
            </Card>
          ) : (
            <div className="space-y-5">
            <Card title="Protección sin collar GPS" description="El Modo Rescate es gratuito y funciona sin collar." icon={<ShieldCheck className="h-5 w-5" />}>
              <ul className="space-y-3">
                {FREE_RESCUE_FEATURES.map((feature) => (
                  <li key={feature.title} className="flex items-start gap-3 rounded-2xl border border-violet-200/70 bg-violet-50/60 p-3 dark:border-white/10 dark:bg-white/[0.05]">
                    <feature.icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    <p className="min-w-0 text-xs text-slate-600 dark:text-slate-300">
                      <strong className="block text-sm text-slate-900 dark:text-white">{feature.title}</strong>
                      {feature.detail}
                    </p>
                  </li>
                ))}
              </ul>
              <form onSubmit={linkCollar} className="mt-5 grid gap-4 border-t border-slate-200/70 pt-4 dark:border-white/10 sm:grid-cols-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white sm:col-span-2"><Radio className="h-4 w-4 text-violet-500" /> Vincular collar PawFinds Live</h3>
                <FormField label="Serie o IMEI" htmlFor="collar-serial">
                  <input ref={serialRef} id="collar-serial" required pattern=".*\S.*" value={collar.serial} onChange={(event) => setCollar((current) => ({ ...current, serial: event.target.value }))} className={inputClass} />
                </FormField>
                <FormField label="Proveedor" htmlFor="collar-provider">
                  <input id="collar-provider" required pattern=".*\S.*" value={collar.provider} onChange={(event) => setCollar((current) => ({ ...current, provider: event.target.value }))} className={inputClass} />
                </FormField>
                <div className="sm:col-span-2"><button type="submit" className={primaryButtonClass}>Vincular Collar GPS</button></div>
              </form>
            </Card>
            <QuickPlan />
            </div>
          )}
        </div>

        <div className={`min-w-0 space-y-5 ${expanded ? "lg:col-span-12" : gps ? "lg:col-span-5" : "lg:col-span-6"}`}>
          {gps ? (
          <Card title="Central de Rescate PawFinds" description={rescue ? "Simulación en curso" : "En espera"} icon={<Radar className="h-5 w-5" />} className={rescue ? "border-rose-300/80 dark:border-rose-400/30" : ""}>
            {rescue ? (
              <>
                <ol>
                  {STAGES.map((stage, index) => {
                    const done = index < stageIndex;
                    const current = index === stageIndex;
                    return (
                      <li key={stage.value} aria-current={current ? "step" : undefined} className="relative flex items-center gap-3 pb-3 last:pb-0">
                        {index < STAGES.length - 1 ? <span aria-hidden="true" className={`absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 ${done ? "bg-violet-400" : "bg-slate-200 dark:bg-white/10"}`} /> : null}
                        {done ? (
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-violet-500 text-white"><Check aria-hidden="true" className="h-3.5 w-3.5" /></span>
                        ) : current ? (
                          <span aria-hidden="true" className="relative grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-rose-500">
                            <span className="gps-signal-ping absolute inset-1 rounded-full bg-rose-500" />
                            <span className="h-2 w-2 rounded-full bg-rose-500" />
                          </span>
                        ) : (
                          <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-slate-300 dark:border-white/15" />
                        )}
                        <span className={`text-xs ${current ? "font-extrabold text-rose-600 dark:text-rose-300" : done ? "font-bold text-slate-900 dark:text-white" : "text-slate-400"}`}>{stage.label}</span>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-violet-200/70 bg-violet-50/60 p-3 dark:border-white/10 dark:bg-white/[0.05]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-violet-500 text-white"><Headset aria-hidden="true" className="h-4 w-4" /></span>
                  <p className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
                    Operador asignado
                    <strong className="block break-words text-sm text-slate-900 dark:text-white">{rescue.operatorName}</strong>
                  </p>
                </div>
                <button type="button" onClick={() => void simulateExit()} className={`${secondaryButtonClass} mt-4 w-full`}>
                  <MapPin className="h-4 w-4" /> Simular salida de zona segura
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300">Activa el Modo Rescate para iniciar el cronómetro, el radar en el mapa y la lista de sectores revisados.</p>
                <button type="button" onClick={() => void persist(() => activateRescue(pet.id), "Modo Rescate activado.")} className={`${primaryButtonClass} mt-4 w-full`}>
                  <Siren className="h-4 w-4" /> Activar Modo Rescate
                </button>
              </>
            )}
          </Card>
          ) : (
            <LockedRescueCenter onUnlock={focusCollarForm} />
          )}

          {pet.sightings?.length ? (
            <Card title="Avistamientos desde el QR" icon={<MapPin className="h-5 w-5" />}>
              <ul className="space-y-2">
                {pet.sightings.map((sighting) => (
                  <li key={sighting.id} className="break-words rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
                    <strong>{sighting.placeText || "Ubicación GPS compartida"}</strong> · {new Date(sighting.reportedAt).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}
                    {sighting.note ? <span className="mt-1 block">{sighting.note}</span> : null}
                    {sighting.phone ? <a href={`tel:${sighting.phone}`} className="mt-1 block font-semibold text-violet-700 dark:text-violet-200">{sighting.phone}</a> : null}
                    {sighting.coordinates ? <a href={`https://www.openstreetmap.org/?mlat=${sighting.coordinates.lat}&mlon=${sighting.coordinates.lng}#map=18/${sighting.coordinates.lat}/${sighting.coordinates.lng}`} target="_blank" rel="noreferrer" className="mt-1 block font-semibold text-violet-700 underline dark:text-violet-200">Ver punto en el mapa</a> : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <section className="pf-bento-panel p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Compass className="h-4 w-4 text-violet-500" /> Rastro en Modo Detective</h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Radio probable orientativo: <strong>{notes.radius}</strong></p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {notes.tips.map((tip) => <li key={tip}>{tip}</li>)}
            </ol>
          </section>

          {rescue ? (
            <section className="pf-bento-panel p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Search className="h-4 w-4 text-rose-500" /> Búsqueda Colaborativa (Sectores ya revisados)</h3>
              <ul className="mt-2 space-y-1.5">
                {rescue.searchedZones.map((zone) => (
                  <li key={zone.id} className="rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
                    <strong>{zone.label}</strong> · {zone.markedBy} · {new Date(zone.markedAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                    {zone.note ? <span className="mt-1 block text-slate-500 dark:text-slate-400">{zone.note}</span> : null}
                  </li>
                ))}
                {rescue.searchedZones.length === 0 ? <li className="text-xs text-slate-500 dark:text-slate-400">Aún no hay sectores marcados.</li> : null}
              </ul>
              <form onSubmit={(event) => void markSector(event)} className="mt-3 flex gap-2">
                <input aria-label="Sector revisado" required pattern=".*\S.*" value={sector} onChange={(event) => setSector(event.target.value)} placeholder="Ej. Parque principal" className={`${inputClass} min-w-0 flex-1`} />
                <button type="submit" className={primaryButtonClass}>Marcar</button>
              </form>
            </section>
          ) : null}
        </div>
      </div>

      <Card title="Identificadores físicos" icon={<Fingerprint className="h-5 w-5" />}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {pet.credentials.map((item) => (
            <li key={item.id} className="min-w-0 rounded-2xl border border-slate-200/80 px-3 py-2.5 dark:border-white/10">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.label}</p>
              <p className="break-all text-xs tabular-nums text-slate-500 dark:text-slate-400">{item.code} · {CREDENTIAL_STATUS[item.status]}</p>
            </li>
          ))}
        </ul>
        <form onSubmit={(event) => void activateCredential(event)} className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Activar placa física QR/NFC o Microchip</h3>
          <PillGroup label="Tipo" value={credential.type} choices={PHYSICAL_TYPES} onChange={(type) => setCredential((current) => ({ ...current, type }))} />
          <div className="flex flex-wrap gap-2">
            <input aria-label="Código de activación" required pattern=".*\S.*" value={credential.code} onChange={(event) => setCredential((current) => ({ ...current, code: event.target.value }))} placeholder="Código impreso o número del chip" className={`${inputClass} min-w-0 flex-1 basis-52`} />
            <button type="submit" className={primaryButtonClass}>Activar</button>
          </div>
        </form>
      </Card>
    </div>
  );
}
