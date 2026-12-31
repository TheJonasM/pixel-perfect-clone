import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCamera, faCat, faCheck, faClock, faCrosshairs, faDog, faEye, faHouse, faLocationDot,
  faPaw, faShieldHalved, faSatelliteDish, faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ComponentType, FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { useTerritory } from "@/contexts/TerritoryContext";
import { MOCK_ALERTS } from "@/data/mockAlerts";
import { createAlert } from "@/services/alertsService";
import { getPetById } from "@/services/petsService";
import { completeDemoIdentityVerification, type IdentityDocumentType } from "@/services/userService";
import type { AlertStatus, Coordinates, PetAlert, Species } from "@/types/alerts";
import type { PetProfile } from "@/types/pets";

type ReportSearch = { lat?: number; lng?: number; petId?: string };
type LocationPickerProps = {
  value: Coordinates | null;
  onPick?: (lat: number, lng: number) => void;
  readOnly?: boolean;
  approximateRadiusMeters?: number;
  recenterRequest?: number;
};
type LocationPickerComponent = ComponentType<LocationPickerProps>;
type PetSize = NonNullable<PetAlert["size"]>;
type LocationPrivacy = NonNullable<PetAlert["locationPrivacy"]>;
type NominatimResult = { id: string; label: string; coordinates: Coordinates };
type NominatimAddress = Record<string, string>;

const REPORT_TYPES: { value: AlertStatus; label: string; subtitle: string; tone: string; icon: IconDefinition }[] = [
  { value: "lost", label: "Perdida", subtitle: "Se extravió", tone: "rose", icon: faPaw },
  { value: "sighted", label: "Avistada", subtitle: "La vi en la calle", tone: "amber", icon: faEye },
  { value: "found", label: "Encontrada", subtitle: "Está a salvo", tone: "emerald", icon: faHouse },
];
const SPECIES_OPTIONS: { value: Species; label: string }[] = [
  { value: "dog", label: "Perro" },
  { value: "cat", label: "Gato" },
  { value: "other", label: "Otro" },
];
const DOCUMENT_OPTIONS: { value: IdentityDocumentType; label: string }[] = [
  { value: "cedula", label: "Cédula" },
  { value: "passport", label: "Pasaporte" },
  { value: "national-id", label: "ID" },
];
const REPORT_LABEL_CLASS = "mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300";
const REPORT_INPUT_CLASS = "rounded-2xl border-slate-200/90 bg-slate-50/80 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100 dark:placeholder:text-slate-500";
const REPORT_TEXTAREA_CLASS = `${REPORT_INPUT_CLASS} resize-none`;
const SIZE_LABEL: Record<PetSize, string> = { small: "Pequeño", medium: "Mediano", large: "Grande" };
const TYPE_LABEL: Record<AlertStatus, string> = { lost: "Perdida", sighted: "Avistada", found: "Encontrada" };
const SPECIES_LABEL: Record<Species, string> = { dog: "perro", cat: "gato", other: "mascota" };
const PET_SPECIES: Record<PetProfile["species"], Species> = { perro: "dog", gato: "cat", otro: "other" };
const PET_SIZE: Record<PetProfile["size"], PetSize> = { pequeno: "small", mediano: "medium", grande: "large" };
const MAX_PHOTO_BYTES = 1_000_000;
const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org";
const MIN_NOMINATIM_INTERVAL_MS = 1_000;
const REPORT_CARD_CLASS = "relative isolate space-y-5 overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.08)] ring-1 ring-inset ring-white/80 backdrop-blur-[2px] transition-all duration-200 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gradient-to-r before:from-[#F43F5E]/40 before:via-[#8B5CF6]/40 before:to-transparent before:content-[''] hover:border-violet-300/70 hover:shadow-[0_14px_34px_-8px_rgba(139,92,246,0.12)] focus-within:border-violet-400/50 focus-within:ring-2 focus-within:ring-violet-500/10 dark:border-white/10 dark:bg-slate-900/90 dark:ring-white/[0.04] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.45)] dark:hover:border-violet-400/30 sm:p-6";
const REPORT_FRAME_CLASS = "relative isolate overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 ring-1 ring-inset ring-white/80 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.08)] backdrop-blur-[2px] transition-all duration-200 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gradient-to-r before:from-[#F43F5E]/40 before:via-[#8B5CF6]/40 before:to-transparent before:content-[''] hover:border-violet-300/70 hover:shadow-[0_14px_34px_-8px_rgba(139,92,246,0.12)] dark:border-white/10 dark:bg-slate-900/90 dark:ring-white/[0.04] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.45)] dark:hover:border-violet-400/30";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAddress(value: unknown): NominatimAddress {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

function safeAddressLabel(value: unknown): string {
  const address = parseAddress(value);
  const localArea = address["neighbourhood"] ?? address["suburb"] ?? address["quarter"] ?? address["city_district"];
  const municipality = address["city"] ?? address["town"] ?? address["village"] ?? address["municipality"] ?? address["county"];
  const region = address["state"] ?? address["state_district"];
  const parts = [address["road"], localArea, municipality, region, address["country"]]
    .filter((part): part is string => Boolean(part?.trim()));
  return [...new Set(parts)].join(", ") || "Lugar cercano";
}

function parseNominatimResults(value: unknown): NominatimResult[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (!isRecord(entry)) return [];
    const lat = parseCoordinate(entry["lat"], -90, 90);
    const lng = parseCoordinate(entry["lon"], -180, 180);
    if (lat === undefined || lng === undefined) return [];
    return [{
      id: String(entry["place_id"] ?? `${lat},${lng},${index}`),
      label: safeAddressLabel(entry["address"]),
      coordinates: { lat, lng },
    }];
  });
}

function jitterCoordinates(point: Coordinates): Coordinates {
  const distanceMeters = 80 + Math.random() * 60;
  const bearing = Math.random() * Math.PI * 2;
  const earthRadiusMeters = 6_378_137;
  const latitudeRadians = (point.lat * Math.PI) / 180;
  const latitudeOffset = (distanceMeters * Math.cos(bearing) / earthRadiusMeters) * (180 / Math.PI);
  const longitudeOffset = (distanceMeters * Math.sin(bearing) / (earthRadiusMeters * Math.max(Math.cos(latitudeRadians), 0.000001))) * (180 / Math.PI);
  const longitude = ((point.lng + longitudeOffset + 540) % 360) - 180;
  return {
    lat: Math.max(-90, Math.min(90, point.lat + latitudeOffset)),
    lng: longitude,
  };
}

function parseCoordinate(value: unknown, min: number, max: number): number | undefined {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
}

function ReportSectionHeading({ icon, title, description }: { icon: IconDefinition; title: string; description?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/10 to-violet-500/15 text-violet-600 dark:text-violet-300">
        <FontAwesomeIcon icon={icon} aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description ? <p className="mt-1 text-xs text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}

export const Route = createFileRoute("/report")({
  validateSearch: (search: Record<string, unknown>): ReportSearch => {
    const lat = parseCoordinate(search["lat"], -90, 90);
    const lng = parseCoordinate(search["lng"], -180, 180);
    const petId = typeof search["petId"] === "string" ? search["petId"] : undefined;
    return {
      ...(petId ? { petId } : {}),
      ...(lat !== undefined ? { lat } : {}),
      ...(lng !== undefined ? { lng } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Reportar mascota — PawFinds" }] }),
  component: ReportPage,
});

function ReportPage() {
  const navigate = useNavigate();
  const { lat, lng, petId } = Route.useSearch();
  const { user, ready: sessionReady } = useSession();
  const { territory } = useTerritory();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasUrlCoordinates = lat !== undefined && lng !== undefined;
  const [status, setStatus] = useState<AlertStatus>("lost");
  const [prefillNotice, setPrefillNotice] = useState("");
  const [species, setSpecies] = useState<Species>("dog");
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [approximateAge, setApproximateAge] = useState("");
  const [size, setSize] = useState<PetSize>("medium");
  const [distinctiveMarks, setDistinctiveMarks] = useState("");
  const [description, setDescription] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [location, setLocation] = useState(hasUrlCoordinates ? "Punto elegido desde el Radar" : "");
  const [coordinates, setCoordinates] = useState<Coordinates>(() => (
    hasUrlCoordinates ? { lat, lng } : territory.center
  ));
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationPrivacy, setLocationPrivacy] = useState<LocationPrivacy>("exact");
  const [locationResults, setLocationResults] = useState<NominatimResult[]>([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [searchLocationError, setSearchLocationError] = useState("");
  const [reverseGeocoding, setReverseGeocoding] = useState(false);
  const [recenterRequest, setRecenterRequest] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [temperament, setTemperament] = useState("");
  const [medicalInfo, setMedicalInfo] = useState("");
  const [hasMicrochip, setHasMicrochip] = useState(false);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [mapComponent, setMapComponent] = useState<LocationPickerComponent | null>(null);
  const [mapError, setMapError] = useState("");
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const [documentType, setDocumentType] = useState<IdentityDocumentType>("cedula");
  const [verificationStep, setVerificationStep] = useState<"document" | "confirm">("document");
  const [verificationError, setVerificationError] = useState("");
  const searchControllerRef = useRef<AbortController | null>(null);
  const reverseControllerRef = useRef<AbortController | null>(null);
  const lastNominatimRequestRef = useRef(0);

  useEffect(() => {
    let active = true;
    void import("@/components/LocationPicker").then(({ default: LocationPicker }) => {
      if (active) setMapComponent(() => LocationPicker);
    }).catch((error: unknown) => {
      console.error("No se pudo cargar el mapa para elegir la ubicación.", error);
      if (active) setMapError("No pudimos cargar el mapa. Puedes continuar escribiendo la zona y usar las coordenadas del territorio.");
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hasUrlCoordinates) {
      setCoordinates({ lat, lng });
      setLocation((current) => current || "Punto elegido desde el Radar");
      setRecenterRequest((request) => request + 1);
    }
  }, [hasUrlCoordinates, lat, lng]);

  useEffect(() => {
    if (!petId) return;
    let active = true;
    void getPetById(petId).then((pet) => {
      if (!active) return;
      if (!pet) {
        setPrefillNotice("No encontramos esa mascota. Completa los datos manualmente.");
        return;
      }
      const { emergency } = pet;
      setStatus("lost");
      setPhoto(pet.photoUrl);
      setName(pet.name);
      setSpecies(PET_SPECIES[pet.species]);
      setBreed(pet.breed);
      setApproximateAge(pet.ageLabel);
      setSize(PET_SIZE[pet.size]);
      setDistinctiveMarks(pet.colorAndMarks.slice(0, 140));
      setDescription(`Se busca a ${pet.name}. Si tienes información, repórtala por PawFinds.`);
      setTemperament([emergency.temperament, emergency.approachNotes].filter(Boolean).join(" ").slice(0, 300));
      setMedicalInfo([
        emergency.medicalConditions,
        emergency.medications.length ? `Medicamentos: ${emergency.medications.join(", ")}.` : "",
        emergency.allergies.length ? `Alergias: ${emergency.allergies.join(", ")}.` : "",
      ].filter(Boolean).join(" ").slice(0, 300));
      setHasMicrochip(pet.credentials.some((item) => item.type === "microchip" && item.status === "active"));
      setPrefillNotice(`Cargamos la ficha de ${pet.name}. Solo confirma el punto en el mapa y publica.`);
    }).catch((error: unknown) => {
      console.error("No se pudo prellenar el reporte con la ficha.", error);
      if (active) setPrefillNotice("No pudimos cargar la ficha. Completa los datos manualmente.");
    });
    return () => { active = false; };
  }, [petId]);

  useEffect(() => () => {
    searchControllerRef.current?.abort();
    reverseControllerRef.current?.abort();
  }, []);

  const requestNominatim = async (url: string, signal: AbortSignal): Promise<unknown> => {
    const elapsed = Date.now() - lastNominatimRequestRef.current;
    const wait = Math.max(0, MIN_NOMINATIM_INTERVAL_MS - elapsed);
    if (wait > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, wait));
    if (signal.aborted) throw new DOMException("La solicitud fue cancelada.", "AbortError");
    lastNominatimRequestRef.current = Date.now();
    const response = await fetch(url, { signal, headers: { "Accept-Language": "es" } });
    if (!response.ok) throw new Error(`Nominatim respondió con HTTP ${response.status}.`);
    const result: unknown = await response.json();
    return result;
  };

  const searchLocation = async () => {
    const query = location.trim();
    if (!query) {
      setSearchLocationError("Escribe una calle, barrio o punto de referencia para ubicarlo.");
      return;
    }

    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;
    setSearchingLocation(true);
    setSearchLocationError("");
    setLocationResults([]);
    setLocationConfirmed(false);
    try {
      const params = new URLSearchParams({
        format: "json",
        limit: "4",
        addressdetails: "1",
        q: query,
      });
      const result = await requestNominatim(`${NOMINATIM_ENDPOINT}/search?${params.toString()}`, controller.signal);
      if (controller.signal.aborted) return;
      const matches = parseNominatimResults(result);
      setLocationResults(matches);
      if (matches.length === 0) setSearchLocationError("No encontramos coincidencias. Prueba con otro barrio o punto cercano.");
    } catch (error) {
      if (isRecord(error) && error["name"] === "AbortError") return;
      console.error("No se pudo buscar la ubicación en Nominatim.", error);
      setSearchLocationError("No se pudo consultar el mapa. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      if (searchControllerRef.current === controller) {
        searchControllerRef.current = null;
        setSearchingLocation(false);
      }
    }
  };

  const reverseGeocode = async (point: Coordinates) => {
    reverseControllerRef.current?.abort();
    const controller = new AbortController();
    reverseControllerRef.current = controller;
    setReverseGeocoding(true);
    try {
      const params = new URLSearchParams({
        format: "json",
        lat: String(point.lat),
        lon: String(point.lng),
        addressdetails: "1",
      });
      const result = await requestNominatim(`${NOMINATIM_ENDPOINT}/reverse?${params.toString()}`, controller.signal);
      if (controller.signal.aborted || !isRecord(result)) return;
      const label = safeAddressLabel(result["address"]);
      if (label !== "Lugar cercano") setLocation((current) => current.trim() ? current : label);
    } catch (error) {
      if (isRecord(error) && error["name"] === "AbortError") return;
      console.warn("No se pudo identificar la zona cercana al punto seleccionado.", error);
    } finally {
      if (reverseControllerRef.current === controller) {
        reverseControllerRef.current = null;
        setReverseGeocoding(false);
      }
    }
  };

  const handleMapPick = (mapLat: number, mapLng: number) => {
    const point = { lat: mapLat, lng: mapLng };
    setCoordinates(point);
    setLocationConfirmed(true);
    setLocationResults([]);
    setSearchLocationError("");
    if (!location.trim()) void reverseGeocode(point);
  };

  const handleSelectLocation = (result: NominatimResult) => {
    reverseControllerRef.current?.abort();
    setCoordinates(result.coordinates);
    setLocation(result.label);
    setLocationConfirmed(true);
    setLocationResults([]);
    setSearchLocationError("");
    setRecenterRequest((request) => request + 1);
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPhotoError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Elige un archivo de imagen válido.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("La foto debe pesar menos de 1 MB para guardarse de forma segura en esta demo.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setPhotoError("No pudimos leer esa foto. Inténtalo con otra imagen.");
    reader.onload = () => {
      if (typeof reader.result === "string") setPhoto(reader.result);
      else setPhotoError("No pudimos leer esa foto. Inténtalo con otra imagen.");
    };
    reader.readAsDataURL(file);
  };

  const getPosition = (enableHighAccuracy: boolean, timeout: number) => new Promise<Coordinates>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Este navegador no ofrece geolocalización."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      reject,
      { enableHighAccuracy, timeout, maximumAge: enableHighAccuracy ? 10_000 : 30_000 },
    );
  });

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setLocationError("");
    try {
      let point: Coordinates;
      try {
        point = await getPosition(true, 8_000);
      } catch {
        point = await getPosition(false, 15_000);
      }
      setCoordinates(point);
      setLocationConfirmed(true);
      setRecenterRequest((request) => request + 1);
      setLocationResults([]);
      setSearchLocationError("");
      if (!location.trim()) void reverseGeocode(point);
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "number"
        ? error.code
        : 0;
      setLocationError(code === 1
        ? "Permiso denegado. Habilita la ubicación para este sitio en el navegador."
        : "No pudimos obtener tu ubicación. Revisa los permisos o continúa eligiendo un punto en el mapa.");
    } finally {
      setLocating(false);
    }
  };

  const handleCompleteVerification = () => {
    setVerificationError("");
    try {
      completeDemoIdentityVerification(documentType);
      setVerificationDialogOpen(false);
      setVerificationStep("document");
    } catch (error) {
      console.error("No se pudo completar la verificación de demostración.", error);
      setVerificationError("No pudimos actualizar el estado de verificación. Inténtalo nuevamente.");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationErrors([]);
    setSubmitError("");
    if (!user?.verified) return;

    const errors: string[] = [];
    if (status === "lost" && !name.trim()) errors.push("Agrega el nombre de la mascota para una alerta de pérdida.");
    if (!photo) errors.push("Agrega una foto o usa la foto de prueba.");
    if (!location.trim()) errors.push("Agrega la zona, barrio o punto de referencia.");
    if (!locationConfirmed) errors.push("Ubica y confirma el punto en el mapa antes de publicar.");
    if (!description.trim()) errors.push("Escribe una descripción breve.");
    if (errors.length) {
      setValidationErrors(errors);
      return;
    }

    const reportText = [
      name,
      breed,
      approximateAge,
      SIZE_LABEL[size],
      distinctiveMarks,
      description,
      temperament,
      medicalInfo,
      additionalNotes,
    ].join(" ");
    const needsModeration = /\b(?:en\s+venta|vendo|anticipo|consignaci[oó]n)\b/i.test(reportText);
    const composedDescription = [
      description.trim(),
      breed.trim() ? `Raza: ${breed.trim()}` : "",
      approximateAge.trim() ? `Edad aproximada: ${approximateAge.trim()}` : "",
      `Tamaño: ${SIZE_LABEL[size]}`,
      distinctiveMarks.trim() ? `Señas particulares: ${distinctiveMarks.trim()}` : "",
    ].filter(Boolean).join(" · ");
    const publicCoordinates = locationPrivacy === "approximate" ? jitterCoordinates(coordinates) : undefined;

    setSubmitting(true);
    try {
      const alert = await createAlert({
        userId: user.uid,
        status,
        species,
        reviewStatus: needsModeration ? "pending" : "approved",
        coordinates,
        locationPrivacy,
        ...(publicCoordinates ? { publicCoordinates, approxRadiusMeters: 150 } : {}),
        name: name.trim() || `${TYPE_LABEL[status]} de ${SPECIES_LABEL[species]}`,
        description: composedDescription,
        location: location.trim(),
        photo,
        urgency: status === "lost" && urgent ? "high" : "medium",
        eventDate: new Date().toISOString(),
        authorName: user.displayName.trim() || "Miembro de la comunidad",
        ...(breed.trim() ? { breed: breed.trim() } : {}),
        ...(approximateAge.trim() ? { approximateAge: approximateAge.trim() } : {}),
        size,
        ...(distinctiveMarks.trim() ? { distinctiveMarks: distinctiveMarks.trim() } : {}),
        ...(temperament.trim() ? { temperament: temperament.trim() } : {}),
        ...(medicalInfo.trim() ? { medicalInfo: medicalInfo.trim() } : {}),
        hasMicrochip,
        ...(additionalNotes.trim() ? { additionalNotes: additionalNotes.trim() } : {}),
      });
      if (needsModeration) {
        toast.success("Tu publicación quedó en revisión por moderación antes de aparecer públicamente.");
      }
      await navigate({ to: "/alerts/$id", params: { id: alert.id } });
    } catch (error) {
      console.error("No se pudo publicar la alerta.", error);
      setSubmitError("No pudimos guardar la alerta. Revisa el espacio disponible en tu navegador e inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const goBack = () => {
    if (window.history.length > 1) window.history.back();
    else void navigate({ to: "/radar" });
  };

  const MapComponent = mapComponent;

  return (
    <AppShell>
      <div className="relative isolate mx-auto max-w-6xl space-y-6 pb-24 pt-2">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[-5rem] -z-10 h-80 rounded-full bg-[radial-gradient(ellipse_at_top,rgba(244,63,94,0.07),rgba(139,92,246,0.055)_42%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(244,63,94,0.11),rgba(139,92,246,0.09)_42%,transparent_72%)]" />
        <button type="button" onClick={goBack} className="relative z-10 inline-flex items-center gap-2 rounded-full border bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-md transition motion-safe:hover:-translate-x-0.5 dark:bg-slate-900/85 dark:text-slate-200">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <header className={`relative z-10 flex flex-col gap-6 bg-gradient-to-br from-white/95 via-rose-50/35 to-violet-50/45 p-6 dark:from-slate-900/90 dark:via-rose-950/20 dark:to-violet-950/30 sm:p-8 lg:flex-row lg:items-center lg:justify-between ${REPORT_FRAME_CLASS}`}>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-violet-200/70 bg-gradient-to-r from-rose-500/[0.07] to-violet-500/[0.09] px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-700 dark:border-white/10 dark:text-violet-200">
              <FontAwesomeIcon icon={faPaw} className="text-rose-500 dark:text-rose-300" />
              Comunidad PawFinds
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Reportar <span className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] bg-clip-text text-transparent">una mascota</span>
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Publica los datos clave para activar la alerta en el Radar y movilizar a la comunidad.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: "Menos de 1 min", icon: faClock },
                { label: "Privacidad de zona", icon: faShieldHalved },
                { label: "Sincronizado con el Radar", icon: faSatelliteDish },
              ].map(({ label, icon }) => (
                <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                  <FontAwesomeIcon icon={icon} className="text-violet-500 dark:text-violet-300" />
                  {label}
                </span>
              ))}
            </div>
          </div>
          {user?.verified ? (
            <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-emerald-200/70 bg-emerald-50/80 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/15 dark:bg-emerald-500/[0.08] dark:text-emerald-200 lg:self-center">
              <FontAwesomeIcon icon={faCheck} />
              Cuenta verificada · Publicación inmediata
            </div>
          ) : null}
        </header>

        {!sessionReady ? (
          <div className={`relative z-10 p-6 text-sm text-muted-foreground ${REPORT_FRAME_CLASS}`}>Cargando tu sesión…</div>
        ) : !user?.verified ? (
          <section className={`relative z-10 p-6 sm:p-8 ${REPORT_FRAME_CLASS}`}>
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-violet-100 text-xl text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <FontAwesomeIcon icon={faShieldHalved} />
              </span>
              <div className="max-w-2xl">
                <h2 className="text-xl font-extrabold">Verifica tu identidad para publicar alertas</h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Para proteger a la comunidad y evitar publicaciones falsas o estafas, validamos tu identidad antes de publicar en el Radar. Tu documento nunca se guarda ni se muestra públicamente.
                </p>
                {user ? (
                  <Button type="button" onClick={() => { setVerificationError(""); setVerificationDialogOpen(true); }} className="mt-5 bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">
                    Verificar mi identidad ahora
                  </Button>
                ) : (
                  <Link to="/login" className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-4 text-sm font-bold text-white hover:opacity-90">
                    Inicia sesión para verificar tu identidad
                  </Link>
                )}
              </div>
            </div>
          </section>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="relative z-10 space-y-5">
            {prefillNotice ? (
              <p role="status" className="rounded-2xl border border-violet-200/80 bg-violet-50 p-4 text-sm font-semibold text-violet-800 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-violet-100">{prefillNotice}</p>
            ) : null}
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <div className="space-y-5">
                <section className={REPORT_CARD_CLASS}>
                  <ReportSectionHeading icon={faPaw} title="Tipo de reporte" description="Elige el tipo de señal que quieres compartir." />
                  <div className="grid gap-2 sm:grid-cols-3">
                    {REPORT_TYPES.map((type) => {
                      const selected = status === type.value;
                      const styles = type.tone === "rose"
                        ? selected ? "border-rose-300 bg-rose-50/80 text-rose-800 ring-2 ring-rose-500/15 dark:border-rose-400/40 dark:bg-rose-500/10 dark:text-rose-200" : "border-slate-200/80 bg-white/70 text-slate-600 hover:border-rose-200 hover:bg-rose-50/40 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300 dark:hover:border-rose-400/30"
                        : type.tone === "amber"
                          ? selected ? "border-amber-300 bg-amber-50/80 text-amber-800 ring-2 ring-amber-500/15 dark:border-amber-400/40 dark:bg-amber-500/10 dark:text-amber-200" : "border-slate-200/80 bg-white/70 text-slate-600 hover:border-amber-200 hover:bg-amber-50/40 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300 dark:hover:border-amber-400/30"
                          : selected ? "border-emerald-300 bg-emerald-50/80 text-emerald-800 ring-2 ring-emerald-500/15 dark:border-emerald-400/40 dark:bg-emerald-500/10 dark:text-emerald-200" : "border-slate-200/80 bg-white/70 text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/40 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300 dark:hover:border-emerald-400/30";
                      const iconTone = type.tone === "rose"
                        ? "bg-rose-100 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300"
                        : type.tone === "amber"
                          ? "bg-amber-100 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300";
                      return (
                        <button key={type.value} type="button" aria-pressed={selected} onClick={() => setStatus(type.value)}
                          className={`flex min-h-[6.25rem] items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 sm:flex-col sm:items-start sm:justify-center sm:p-4 ${styles}`}>
                          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${iconTone}`}>
                            <FontAwesomeIcon icon={type.icon} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold tracking-tight">{type.label}</span>
                            <span className="mt-0.5 block text-xs opacity-70">{type.subtitle}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {status === "found" ? (
                    <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
                      Consejo de seguridad: omite 1 detalle único (como una mancha o nombre al que responde) para confirmar al tutor real cuando te contacte.
                    </p>
                  ) : null}
                </section>

                <section className={REPORT_CARD_CLASS}>
                  <div className="flex items-center justify-between gap-3">
                    <ReportSectionHeading icon={faCamera} title="Foto de la mascota" description="Una foto clara ayuda a reconocerla rápidamente." />
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={handlePhotoChange} />
                  {photo ? (
                    <img src={photo} alt="Vista previa de la mascota" className="mt-4 h-56 w-full rounded-2xl bg-muted object-cover" />
                  ) : (
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-4 grid h-48 w-full place-items-center rounded-2xl border border-dashed border-slate-300/90 bg-slate-50/70 text-slate-600 transition-all hover:border-violet-400/70 hover:bg-violet-50/60 dark:border-white/15 dark:bg-white/[0.025] dark:text-slate-300 dark:hover:bg-violet-500/[0.06]">
                      <span className="flex flex-col items-center gap-3">
                        <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-rose-500/10 to-violet-500/15 text-violet-600 dark:text-violet-300"><FontAwesomeIcon icon={faCamera} className="text-lg" /></span>
                        <span><span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Sube una foto nítida</span><span className="mt-1 block text-xs text-muted-foreground">JPG, PNG o WebP · máx. 1 MB</span></span>
                      </span>
                    </button>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {photo ? <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>Cambiar foto</Button> : null}
                    <button type="button" onClick={() => { setPhoto(MOCK_ALERTS[1]!.photo); setPhotoError(""); }} className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-200">
                      <FontAwesomeIcon icon={faCamera} />Usar foto de prueba
                    </button>
                    <span className="text-xs text-muted-foreground">JPG, PNG o WebP · máx. 1 MB</span>
                  </div>
                  {photoError ? <p role="alert" className="mt-2 text-sm text-destructive">{photoError}</p> : null}
                </section>

                <section className={REPORT_CARD_CLASS}>
                  <ReportSectionHeading icon={faPaw} title="Datos principales de la mascota" description="Ayúdanos a reconocerla con información clara." />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pet-name" className={REPORT_LABEL_CLASS}>Nombre {status === "lost" ? "" : "(opcional)"}</Label>
                      <Input className={REPORT_INPUT_CLASS} id="pet-name" value={name} onChange={(event) => setName(event.target.value)} required={status === "lost"} maxLength={70} placeholder={status === "lost" ? "Ej. Luna" : "Sin nombre conocido"} />
                    </div>
                    <div className="space-y-1.5">
                      <span className={REPORT_LABEL_CLASS}>Especie</span>
                      <div role="group" aria-label="Especie" className="flex min-h-11 items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 dark:border-white/10 dark:bg-white/[0.04]">
                        {SPECIES_OPTIONS.map((option) => {
                          const active = species === option.value;
                          const speciesIcon = option.value === "dog" ? faDog : option.value === "cat" ? faCat : faPaw;
                          return (
                            <button key={option.value} type="button" aria-pressed={active} onClick={() => setSpecies(option.value)}
                              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition ${active ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}>
                              <FontAwesomeIcon icon={speciesIcon} className="text-[11px] text-violet-500 dark:text-violet-300" />{option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pet-breed" className={REPORT_LABEL_CLASS}>Raza (si se conoce)</Label>
                      <Input className={REPORT_INPUT_CLASS} id="pet-breed" value={breed} onChange={(event) => setBreed(event.target.value)} maxLength={80} placeholder="Ej. Criolla" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pet-age" className={REPORT_LABEL_CLASS}>Edad aproximada</Label>
                      <Input className={REPORT_INPUT_CLASS} id="pet-age" value={approximateAge} onChange={(event) => setApproximateAge(event.target.value)} maxLength={40} placeholder="Ej. 3 años" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <span className={REPORT_LABEL_CLASS}>Tamaño</span>
                      <div role="group" aria-label="Tamaño" className="flex min-h-11 items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 dark:border-white/10 dark:bg-white/[0.04]">
                        {Object.entries(SIZE_LABEL).map(([value, label]) => {
                          const active = size === value;
                          return <button key={value} type="button" aria-pressed={active} onClick={() => setSize(value as PetSize)}
                            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${active ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}>{label}</button>;
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pet-marks" className={REPORT_LABEL_CLASS}>Señas particulares / collar</Label>
                      <Input className={REPORT_INPUT_CLASS} id="pet-marks" value={distinctiveMarks} onChange={(event) => setDistinctiveMarks(event.target.value)} maxLength={140} placeholder="Ej. Collar rosado, mancha blanca en el pecho" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pet-description" className={REPORT_LABEL_CLASS}>Descripción breve</Label>
                      <Textarea className={`${REPORT_TEXTAREA_CLASS} min-h-24`} id="pet-description" value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={500} rows={3} placeholder="¿Qué debe saber la comunidad para ayudar?" />
                    </div>
                    {status === "lost" ? (
                      <div className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200/70 bg-gradient-to-r from-rose-50/80 to-violet-50/70 p-4 dark:border-white/10 dark:from-rose-500/[0.06] dark:to-violet-500/[0.07] sm:col-span-2">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300"><FontAwesomeIcon icon={faTriangleExclamation} /></span>
                          <Label htmlFor="urgent-report" className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200">Necesita ayuda urgente</Label>
                        </div>
                        <Switch id="urgent-report" checked={urgent} onCheckedChange={setUrgent} className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-[#F43F5E] data-[state=checked]:to-[#8B5CF6]" />
                      </div>
                    ) : null}
                  </div>
                </section>
              </div>

              <div className="space-y-5">
                <section className={REPORT_CARD_CLASS}>
                  <ReportSectionHeading icon={faLocationDot} title="Ubicación" description="Indica el último punto donde fue vista y confirma el pin." />
                  <div className="space-y-1.5">
                    <Label htmlFor="report-location" className={REPORT_LABEL_CLASS}>Último punto donde fue vista (calle, esquina, barrio o parque)</Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input className={`${REPORT_INPUT_CLASS} min-h-11 flex-1`} id="report-location" value={location} onChange={(event) => {
                        setLocation(event.target.value);
                        setLocationConfirmed(false);
                        setSearchLocationError("");
                        setLocationResults([]);
                      }} onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void searchLocation();
                        }
                      }} required maxLength={140} placeholder="Ej. Parque principal, La Ceja" />
                      <Button type="button" variant="outline" onClick={() => void searchLocation()} disabled={searchingLocation} className="min-h-11 shrink-0 rounded-2xl border-slate-200/90 px-4 dark:border-white/10">
                        {searchingLocation ? "Buscando…" : "Ubicar en el mapa"}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">Por seguridad, evita escribir el número exacto de tu casa o apartamento.</p>
                  </div>
                  {locationResults.length > 0 ? (
                    <ul aria-label="Coincidencias de ubicación" className="max-h-52 overflow-y-auto rounded-2xl border bg-background p-1 shadow-soft">
                      {locationResults.slice(0, 4).map((result) => (
                        <li key={result.id}>
                          <button type="button" onClick={() => handleSelectLocation(result)} className="w-full rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-muted">
                            <span className="block font-semibold">{result.label}</span>
                            <span className="mt-1 block text-xs text-muted-foreground">{result.coordinates.lat.toFixed(5)}, {result.coordinates.lng.toFixed(5)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {searchLocationError ? <p role="alert" className="text-sm text-destructive">{searchLocationError}</p> : null}
                  <div>
                    <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">Privacidad de la ubicación</p>
                    <div role="group" aria-label="Privacidad de ubicación" className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 dark:border-white/10 dark:bg-white/[0.04]">
                      <button type="button" aria-pressed={locationPrivacy === "exact"} onClick={() => setLocationPrivacy("exact")}
                        className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${locationPrivacy === "exact" ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}>
                        Punto exacto
                      </button>
                      <button type="button" aria-pressed={locationPrivacy === "approximate"} onClick={() => setLocationPrivacy("approximate")}
                        className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${locationPrivacy === "approximate" ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}>
                        Zona aproximada (~150 m)
                      </button>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleUseCurrentLocation()} disabled={locating} className="rounded-full border-slate-200/90 px-4 dark:border-white/10">
                    <FontAwesomeIcon icon={faCrosshairs} className="mr-2" />
                    {locating ? "Buscando ubicación…" : "Usar mi ubicación actual"}
                  </Button>
                  {locationError ? <p role="alert" className="text-sm text-destructive">{locationError}</p> : null}
                  <div className="h-[220px] overflow-hidden rounded-2xl border border-slate-200/90 bg-muted dark:border-white/10">
                    {MapComponent ? (
                      <MapComponent value={coordinates} onPick={handleMapPick}
                        {...(locationPrivacy === "approximate" ? { approximateRadiusMeters: 150 } : {})}
                        recenterRequest={recenterRequest} />
                    ) : mapError ? (
                      <p role="alert" className="grid h-full place-items-center p-4 text-center text-sm text-muted-foreground">{mapError}</p>
                    ) : (
                      <div className="grid h-full place-items-center text-sm text-muted-foreground">Cargando mapa…</div>
                    )}
                  </div>
                  {reverseGeocoding ? <p role="status" className="text-xs text-muted-foreground">Identificando el barrio o zona cercana…</p> : null}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 font-mono text-[11px] tabular-nums text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                      <FontAwesomeIcon icon={faLocationDot} className="text-violet-500 dark:text-violet-300" />
                      {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}
                    </p>
                    {locationConfirmed ? (
                      <p role="status" className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/80 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/15 dark:bg-emerald-500/[0.08] dark:text-emerald-200">
                        <FontAwesomeIcon icon={faCheck} />Punto confirmado
                      </p>
                    ) : (
                      <p role="status" className="rounded-full border border-amber-200/70 bg-amber-50/80 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:border-amber-400/15 dark:bg-amber-500/[0.08] dark:text-amber-200">
                        Confirma el punto en el mapa
                      </p>
                    )}
                  </div>
                </section>

                <section className={REPORT_CARD_CLASS}>
                  <ReportSectionHeading icon={faShieldHalved} title="Otros datos y cuidados" description="Detalles útiles para acercarse y brindarle ayuda segura." />
                  <div className="space-y-1.5">
                    <Label htmlFor="pet-temperament" className={REPORT_LABEL_CLASS}>Temperamento / cómo acercarse</Label>
                    <Textarea className={`${REPORT_TEXTAREA_CLASS} min-h-20`} id="pet-temperament" value={temperament} onChange={(event) => setTemperament(event.target.value)} maxLength={300} rows={2} placeholder="Ej. Es asustadiza, no correr detrás" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pet-medical" className={REPORT_LABEL_CLASS}>Condición médica o medicación (opcional)</Label>
                    <Textarea className={`${REPORT_TEXTAREA_CLASS} min-h-20`} id="pet-medical" value={medicalInfo} onChange={(event) => setMedicalInfo(event.target.value)} maxLength={300} rows={2} placeholder="Ej. Necesita su medicamento diario" />
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/[0.035]">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-rose-500/10 to-violet-500/15 text-violet-600 dark:text-violet-300"><FontAwesomeIcon icon={faShieldHalved} /></span>
                      <Label htmlFor="pet-microchip" className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200">Tiene microchip o placa identificadora</Label>
                    </div>
                    <Checkbox id="pet-microchip" checked={hasMicrochip} onCheckedChange={(checked) => setHasMicrochip(checked === true)} className="h-5 w-5 rounded-md data-[state=checked]:border-0 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-[#F43F5E] data-[state=checked]:to-[#8B5CF6]" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pet-extra" className={REPORT_LABEL_CLASS}>Otros datos adicionales</Label>
                    <Textarea className={`${REPORT_TEXTAREA_CLASS} min-h-24`} id="pet-extra" value={additionalNotes} onChange={(event) => setAdditionalNotes(event.target.value)} maxLength={500} rows={3} placeholder="Cualquier dato extra que ayude a cuidarla o reconocerla" />
                  </div>
                </section>

              </div>
            </div>

            {validationErrors.length ? (
              <ul role="alert" className="space-y-1 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                {validationErrors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            ) : null}
            {submitError ? <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">{submitError}</p> : null}
            <div className={`flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${REPORT_FRAME_CLASS}`}>
              <p className="flex max-w-xl items-start gap-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <FontAwesomeIcon icon={faShieldHalved} className="mt-0.5 shrink-0 text-violet-600 dark:text-violet-300" />
                <span>Al publicar, confirmas que la información es de buena fe y que no incluye datos privados de otras personas.</span>
              </p>
              <Button type="submit" disabled={submitting || !locationConfirmed} className="min-h-12 w-full rounded-2xl bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] px-6 text-white shadow-[0_10px_26px_-12px_rgba(139,92,246,0.75)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(139,92,246,0.8)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-400 disabled:text-slate-600 disabled:shadow-none dark:disabled:from-slate-700 dark:disabled:to-slate-800 dark:disabled:text-slate-400 sm:w-auto">
                <FontAwesomeIcon icon={submitting ? faTriangleExclamation : faPaw} className="mr-2" />
                {submitting ? "Publicando…" : "Publicar alerta en el Radar"}
              </Button>
            </div>
          </form>
        )}
      </div>

      <Dialog open={verificationDialogOpen} onOpenChange={(open) => {
        setVerificationDialogOpen(open);
        if (!open) setVerificationStep("document");
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Verificación de identidad · Nivel 2</DialogTitle>
            <DialogDescription>Flujo de demostración: no pedimos ni almacenamos fotos o números de documentos.</DialogDescription>
          </DialogHeader>
          {verificationStep === "document" ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">Elige el tipo de documento</p>
              <div role="group" aria-label="Tipo de documento" className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 dark:border-white/10 dark:bg-white/[0.04]">
                {DOCUMENT_OPTIONS.map((option) => (
                  <button key={option.value} type="button" aria-pressed={documentType === option.value} onClick={() => setDocumentType(option.value)}
                    className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${documentType === option.value ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}>
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">En esta demo solo simularemos una validación segura. No selecciones ni cargues archivos.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-100">
              <p className="flex items-center gap-2 font-bold"><FontAwesomeIcon icon={faCheck} />Validación segura simulada</p>
              <p className="mt-2">Al continuar, guardaremos únicamente el estado “Verificado” en tu cuenta para habilitar las publicaciones de prueba.</p>
            </div>
          )}
          {verificationError ? <p role="alert" className="text-sm text-destructive">{verificationError}</p> : null}
          <DialogFooter>
            {verificationStep === "document" ? (
              <Button type="button" onClick={() => setVerificationStep("confirm")} className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">Continuar</Button>
            ) : (
              <Button type="button" onClick={handleCompleteVerification} className="bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] text-white hover:opacity-90">Completar validación segura</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
