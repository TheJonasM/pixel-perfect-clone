import { createFileRoute, Link, notFound, useRouterState } from "@tanstack/react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faCheck, faClock, faCopy, faFlag, faLocationDot, faMapLocationDot, faPaw, faPhone, faShieldHalved, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { useTerritory } from "@/contexts/TerritoryContext";
import {
  createCommunitySighting,
  distanceKm,
  getAlertPublicCoordinates,
  getAlertById,
  getCommunitySightings,
  markAlertFound,
  reportSuspiciousAlert,
  requestSafeContact,
  type CommunitySighting,
  type SuspiciousReportReason,
} from "@/services/alertsService";
import { getStoredAccounts } from "@/services/userService";
import type { PetAlert } from "@/types/alerts";
import type { UserProfile } from "@/types/user";

export const Route = createFileRoute("/alerts/$id")({
  loader: async ({ params }) => {
    const alert = await getAlertById(params.id);
    if (!alert) throw notFound();
    return { alert };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.alert.name ?? "Alerta"} — PawFinds` },
      { name: "description", content: loaderData?.alert.description ?? "Información de una alerta de mascota." },
    ],
  }),
  component: AlertDetailPage,
});

const STATUS_LABEL: Record<PetAlert["status"], string> = {
  lost: "Perdida",
  sighted: "Avistada",
  found: "Encontrada",
};
const STATUS_CLASS: Record<PetAlert["status"], string> = {
  lost: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  sighted: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  found: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};
const SPECIES_LABEL: Record<PetAlert["species"], string> = { dog: "Perro", cat: "Gato", other: "Otro" };
const SIZE_LABEL: Record<NonNullable<PetAlert["size"]>, string> = {
  small: "Pequeño",
  medium: "Mediano",
  large: "Grande",
};
const SUSPICIOUS_REASONS: { value: SuspiciousReportReason; label: string }[] = [
  { value: "Posible estafa / extorsión", label: "Posible estafa / extorsión" },
  { value: "Foto falsa o de internet", label: "Foto falsa o de internet" },
  { value: "Venta encubierta", label: "Venta encubierta" },
  { value: "Caso ya resuelto", label: "Caso ya resuelto" },
];

function colombiaDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(value));
}

function AlertDetailPage() {
  const { alert: initialAlert } = Route.useLoaderData();
  const routeHash = useRouterState({ select: (state) => state.location.hash });
  const { user } = useSession();
  const { territory, userCoordinates } = useTerritory();
  const [alert, setAlert] = useState(initialAlert);
  const [sightings, setSightings] = useState<CommunitySighting[]>([]);
  const [tutorProfile, setTutorProfile] = useState<UserProfile | null>(null);
  const [sightingFormOpen, setSightingFormOpen] = useState(false);
  const [sightingZone, setSightingZone] = useState("");
  const [sightingTime, setSightingTime] = useState("");
  const [sightingDescription, setSightingDescription] = useState("");
  const [sightingError, setSightingError] = useState("");
  const [contactRequested, setContactRequested] = useState(false);
  const [suspiciousDialogOpen, setSuspiciousDialogOpen] = useState(false);
  const [suspiciousReason, setSuspiciousReason] = useState<SuspiciousReportReason>("Posible estafa / extorsión");
  const [suspiciousSubmitted, setSuspiciousSubmitted] = useState(false);
  const [actionError, setActionError] = useState("");
  const reference = userCoordinates ?? territory.center;
  const publicCoordinates = getAlertPublicCoordinates(alert);
  const distance = reference ? distanceKm(reference, publicCoordinates) : null;
  const isOwner = Boolean(user?.uid && alert.userId && user.uid === alert.userId);
  const userVerified = Boolean(user?.verified);
  const tutorVerified = Boolean(tutorProfile?.verified);
  const hasCareInfo = Boolean(
    alert.temperament?.trim()
    || alert.medicalInfo?.trim()
    || alert.hasMicrochip
    || alert.additionalNotes?.trim(),
  );
  const publicPhone = userVerified && tutorVerified && tutorProfile?.phone && !tutorProfile.phonePrivate
    ? tutorProfile.phone
    : null;
  const whatsappNumber = publicPhone?.replace(/[^\d]/g, "") ?? "";
  const breed = useMemo(() => {
    if (alert.breed?.trim()) return alert.breed.trim();
    const match = alert.description.match(/\b(?:crioll[oa]|labrador|golden retriever|pastor alemán|beagle|poodle|persa|siam[eé]s|angora)\b/i);
    return match?.[0] ?? "Por confirmar";
  }, [alert.breed, alert.description]);
  const size = useMemo(() => {
    if (alert.size) return SIZE_LABEL[alert.size];
    const match = alert.description.match(/\b(?:pequeñ[oa]|median[oa]|grand[ea])\b/i);
    return match?.[0] ?? "Por confirmar";
  }, [alert.description, alert.size]);
  const distinguishingMarks = useMemo(() => {
    if (alert.distinctiveMarks?.trim()) return alert.distinctiveMarks.trim();
    const match = alert.description.match(/\b(?:collar|placa|mancha|marca|orejas|cicatriz)[^.!?]*/i);
    return match?.[0]?.trim() ?? "Por confirmar";
  }, [alert.description, alert.distinctiveMarks]);

  useEffect(() => {
    let active = true;
    void getCommunitySightings(alert.id).then((items) => {
      if (active) setSightings(items);
    }).catch((error: unknown) => {
      console.error("No se pudieron cargar los avistamientos comunitarios.", error);
      if (active) setActionError("No se pudo cargar la línea de tiempo de avistamientos.");
    });
    if (alert.userId) {
      try {
        const account = getStoredAccounts().find((stored) => stored.profile.uid === alert.userId);
        if (active) setTutorProfile(account?.profile ?? null);
      } catch (error) {
        console.error("No se pudo cargar el perfil del tutor.", error);
        if (active) setActionError("No se pudo cargar la información del tutor.");
      }
    } else {
      setTutorProfile(null);
    }
    return () => {
      active = false;
    };
  }, [alert.id, alert.userId]);

  useEffect(() => {
    if (routeHash === "#sighting") setSightingFormOpen(true);
  }, [routeHash]);

  useEffect(() => {
    if (!sightingFormOpen) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("sighting-zone")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [sightingFormOpen]);

  const handleSightingSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSightingError("");
    try {
      const newSighting = await createCommunitySighting(alert.id, {
        location: sightingZone,
        approximateTime: sightingTime,
        description: sightingDescription,
        ...(user?.uid ? { reporterId: user.uid } : {}),
      });
      setSightings((current) => [newSighting, ...current]);
      setSightingZone("");
      setSightingTime("");
      setSightingDescription("");
      setSightingFormOpen(false);
      toast.success("Avistamiento agregado a la línea de tiempo.");
    } catch (error) {
      console.error("No se pudo guardar el avistamiento.", error);
      setSightingError("No se pudo guardar el avistamiento. Revisa los datos e inténtalo de nuevo.");
    }
  };

  const handleContactRequest = async () => {
    if (!user?.uid) {
      setActionError("Inicia sesión para solicitar contacto seguro.");
      return;
    }
    try {
      await requestSafeContact(alert.id, user.uid);
      setContactRequested(true);
      setActionError("");
    } catch (error) {
      console.error("No se pudo registrar la solicitud de contacto.", error);
      setActionError("No se pudo registrar la solicitud de contacto. Inténtalo de nuevo.");
    }
  };

  const handleMarkFound = async () => {
    if (!user?.uid) return;
    try {
      const updatedAlert = await markAlertFound(alert.id, user.uid);
      setAlert(updatedAlert);
      setActionError("");
      toast.success("La alerta se marcó como encontrada.");
    } catch (error) {
      console.error("No se pudo actualizar el estado de la alerta.", error);
      setActionError("No se pudo actualizar la alerta. Inténtalo de nuevo.");
    }
  };

  const handleShare = async () => {
    try {
      const url = window.location.href.split("#")[0];
      const message = `${alert.name}: ${alert.description} ${url}`;
      await navigator.clipboard.writeText(message);
      toast.success("¡Enlace copiado!");
    } catch (error) {
      console.error("No se pudo copiar el enlace de la alerta.", error);
      setActionError("No se pudo copiar el enlace. Comprueba los permisos del navegador.");
    }
  };

  const handleSuspiciousReport = async () => {
    if (!user?.uid) {
      setActionError("Inicia sesión para reportar una publicación.");
      return;
    }
    try {
      await reportSuspiciousAlert(alert.id, suspiciousReason, user.uid);
      setSuspiciousSubmitted(true);
      setSuspiciousDialogOpen(false);
      setActionError("");
    } catch (error) {
      console.error("No se pudo registrar el reporte de publicación.", error);
      setActionError("No se pudo registrar el reporte. Inténtalo de nuevo.");
    }
  };

  const formattedUpdates = alert.updates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const timeForUpdate = (value: string) => colombiaDate(value);
  const whatsappHref = whatsappNumber.length >= 8
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hola, te contacto por la alerta de ${alert.name} en PawFinds.`)}`
    : null;

  useEffect(() => {
    setAlert(initialAlert);
  }, [initialAlert]);

  return (
    <div className="mx-auto max-w-6xl pb-24">
        <Link to="/alerts" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
          <FontAwesomeIcon icon={faArrowLeft} /> Volver a alertas
        </Link>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
          <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
            <div className="relative aspect-[4/3] bg-muted">
              <img src={alert.photo} alt={alert.name} className="h-full w-full object-cover" />
              <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-sm font-bold ${STATUS_CLASS[alert.status]}`}>
                {STATUS_LABEL[alert.status]}
              </span>
            </div>
            <div className="space-y-5 p-5 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl font-extrabold tracking-tight">{alert.name}</h1>
                  {alert.urgency === "high" || alert.urgency === "critical" ? (
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                      Necesita ayuda urgente
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-muted-foreground">{alert.description}</p>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><FontAwesomeIcon icon={faLocationDot} />{alert.location}</span>
                <span className="inline-flex items-center gap-2"><FontAwesomeIcon icon={faClock} />{timeForUpdate(alert.createdAt)}</span>
                {distance !== null ? <span>{distance.toFixed(1)} km desde {userCoordinates ? "tu ubicación" : territory.name}</span> : null}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <InfoChip label="Especie" value={SPECIES_LABEL[alert.species]} />
                <InfoChip label="Raza" value={breed} />
                <InfoChip label="Tamaño" value={size} />
                <InfoChip label="Señas / collar" value={distinguishingMarks} />
              </div>
              <InfoChip label="Última zona vista" value={alert.location} wide />

              {hasCareInfo ? (
                <section className="space-y-3 rounded-2xl border bg-card p-4">
                  <h2 className="font-extrabold">Otros datos y cuidados</h2>
                  {alert.temperament?.trim() ? <InfoChip label="Temperamento / cómo acercarse" value={alert.temperament} /> : null}
                  {alert.medicalInfo?.trim() ? <InfoChip label="Condición médica o medicación" value={alert.medicalInfo} /> : null}
                  {alert.hasMicrochip ? <InfoChip label="Identificación" value="Tiene microchip o placa identificadora" /> : null}
                  {alert.additionalNotes?.trim() ? <InfoChip label="Otros datos adicionales" value={alert.additionalNotes} /> : null}
                </section>
              ) : null}

              {formattedUpdates.length > 0 ? (
                <div className="border-t pt-4">
                  <h2 className="mb-3 font-bold">Actualizaciones del tutor</h2>
                  <ul className="space-y-3">
                    {formattedUpdates.map((update) => (
                      <li key={`${update.createdAt}-${update.id}`} className="rounded-2xl bg-muted/60 p-3">
                        <p className="text-sm">{update.text}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{timeForUpdate(update.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button type="button" onClick={() => setSightingFormOpen((open) => !open)} className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">
                  Reportar avistamiento
                </Button>
                <Button type="button" variant="outline" onClick={() => void handleShare()}>
                  <FontAwesomeIcon icon={faCopy} className="mr-2" />Compartir alerta
                </Button>
                {isOwner && alert.status !== "found" ? (
                  <Button type="button" variant="outline" onClick={() => void handleMarkFound()}>
                    <FontAwesomeIcon icon={faCheck} className="mr-2" />Marcar como encontrada
                  </Button>
                ) : null}
              </div>

              {sightingFormOpen ? (
                <form id="sighting" onSubmit={(event) => void handleSightingSubmit(event)} className="space-y-4 rounded-2xl border bg-muted/30 p-4">
                  <h2 className="font-bold">Cuéntanos dónde la viste</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="sighting-zone">Zona o punto de referencia</Label>
                      <Input id="sighting-zone" value={sightingZone} onChange={(event) => setSightingZone(event.target.value)} required maxLength={120} placeholder="Ej. Parque principal" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sighting-time">Hora aproximada</Label>
                      <Input id="sighting-time" value={sightingTime} onChange={(event) => setSightingTime(event.target.value)} required maxLength={80} placeholder="Ej. Hoy, cerca de las 3 p. m." />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sighting-description">Descripción breve</Label>
                    <Textarea id="sighting-description" value={sightingDescription} onChange={(event) => setSightingDescription(event.target.value)} required minLength={4} maxLength={500} rows={3} placeholder="Describe qué observaste para ayudar a identificarla." />
                  </div>
                  {sightingError ? <p role="alert" className="text-sm text-destructive">{sightingError}</p> : null}
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setSightingFormOpen(false)}>Cancelar</Button>
                    <Button type="submit" className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">Guardar avistamiento</Button>
                  </div>
                </form>
              ) : null}
            </div>
          </section>

          <aside className="space-y-5">
            <section id="contact" className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  <FontAwesomeIcon icon={faPaw} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted-foreground">Publicado por</p>
                  <p className="mt-0.5 truncate font-bold">{alert.authorName}</p>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <FontAwesomeIcon icon={faCheck} />{tutorVerified ? "Verificado" : "Identidad pendiente de verificar"}
                  </span>
                </div>
              </div>
              <div className="mt-5 space-y-3">
                {userVerified ? (
                  <Button type="button" className="w-full bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90" onClick={() => void handleContactRequest()}>
                    <FontAwesomeIcon icon={faShieldHalved} className="mr-2" />Solicitar contacto seguro
                  </Button>
                ) : (
                  <Link to="/profile/edit" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-4 py-2 text-center text-sm font-bold text-white hover:opacity-90">
                    <FontAwesomeIcon icon={faShieldHalved} />Verificar cuenta para solicitar contacto
                  </Link>
                )}
                {contactRequested ? (
                  <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
                    Solicitud registrada. El tutor podrá coordinar contigo por los canales protegidos de PawFinds.
                  </p>
                ) : null}
                {contactRequested && tutorVerified && publicPhone && whatsappHref ? (
                  <a href={whatsappHref} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-center text-sm font-bold text-white transition hover:bg-emerald-700">
                    <FontAwesomeIcon icon={faPhone} />Abrir WhatsApp protegido
                  </a>
                ) : null}
                {!userVerified ? (
                  <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
                    Para proteger a la comunidad, verifica tu cuenta antes de solicitar información de contacto.
                    <Link to="/profile/edit" className="ml-1 font-bold underline underline-offset-2">Verificar cuenta</Link>
                  </div>
                ) : userVerified && (!tutorVerified || !publicPhone) ? (
                  <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                    El contacto directo no está publicado. Puedes dejar una solicitud segura sin exponer datos privados.
                  </p>
                ) : null}
              </div>
            </section>

            <section className="rounded-3xl border border-amber-300/70 bg-amber-50/80 p-4 text-sm text-amber-950 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-100">
              <p className="flex gap-2">
                <FontAwesomeIcon icon={faShieldHalved} className="mt-0.5 shrink-0" />
                <span>Por tu seguridad, nunca envíes dinero por adelantado sin ver a la mascota en persona o por videollamada en vivo.</span>
              </p>
            </section>

            <Link to="/radar" search={{ alertId: alert.id, lat: publicCoordinates.lat, lng: publicCoordinates.lng }} className="flex items-center justify-center gap-2 rounded-2xl border bg-card px-4 py-3 text-sm font-bold shadow-sm transition hover:bg-muted">
              <FontAwesomeIcon icon={faMapLocationDot} />Ver en el radar
            </Link>

            <section className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold">Línea de tiempo de avistamientos</h2>
                  <p className="text-sm text-muted-foreground">Aportes de la comunidad</p>
                </div>
                <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{sightings.length}</span>
              </div>
              {sightings.length ? (
                <ol className="mt-4 space-y-3">
                  {sightings.map((sighting) => (
                    <li key={sighting.id} className="rounded-2xl border bg-background p-3">
                      <p className="font-semibold">{sighting.location}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{sighting.approximateTime} · {colombiaDate(sighting.createdAt)}</p>
                      <p className="mt-2 text-sm">{sighting.description}</p>
                      <p className="mt-3 border-t pt-2 text-xs font-medium text-amber-700 dark:text-amber-300">Avistamiento comunitario · pendiente de confirmar por el tutor</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-4 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">Aún no hay avistamientos comunitarios. Si la viste, comparte la información.</p>
              )}
            </section>

            {actionError ? <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{actionError}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setSuspiciousDialogOpen(true)} className="text-sm font-medium text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-foreground">
                <FontAwesomeIcon icon={faFlag} className="mr-2" />Reportar publicación sospechosa
              </button>
              {suspiciousSubmitted ? <span role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Gracias, el equipo de moderación revisará esta alerta</span> : null}
            </div>
          </aside>
        </div>

        <Dialog open={suspiciousDialogOpen} onOpenChange={setSuspiciousDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reportar publicación sospechosa</DialogTitle>
              <DialogDescription>Selecciona el motivo que mejor describe tu preocupación. El reporte se guarda de forma privada para revisión.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {SUSPICIOUS_REASONS.map((reason) => (
                <label key={reason.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${suspiciousReason === reason.value ? "border-violet-500 bg-violet-50 dark:bg-violet-500/10" : "hover:bg-muted"}`}>
                  <input type="radio" name="suspicious-reason" value={reason.value} checked={suspiciousReason === reason.value} onChange={() => setSuspiciousReason(reason.value)} />
                  {reason.label}
                </label>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSuspiciousDialogOpen(false)}>Cancelar</Button>
              <Button type="button" onClick={() => void handleSuspiciousReport()} className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">
                <FontAwesomeIcon icon={faTriangleExclamation} className="mr-2" />Enviar reporte
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  );
}

function InfoChip({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  const displayValue = value.trim().replace(/^./u, (character) => character.toLocaleUpperCase("es-CO"));
  return (
    <div className={`min-w-0 rounded-2xl bg-muted/60 p-3 ${wide ? "col-span-full" : ""}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">{displayValue}</p>
    </div>
  );
}
