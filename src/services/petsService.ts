import lunaPhoto from "@/assets/pet-1.jpg";
import miloPhoto from "@/assets/pet-2.jpg";
import type {
  PetCredential,
  PetGpsDevice,
  PetGuardian,
  PetHealthReminder,
  PetProfile,
  PetSighting,
} from "@/types/pets";

export const PETS_STORAGE_KEY = "pawfinds:v1:pets";
export const PETS_CHANGE_EVENT = "pawfinds:pets-change";

export type CreatePetInput = Pick<PetProfile, "name" | "species"> &
  Partial<
    Omit<
      PetProfile,
      | "id"
      | "pawfindsId"
      | "createdAt"
      | "updatedAt"
      | "name"
      | "species"
      | "credentials"
      | "guardians"
    >
  >;

const demoPets: PetProfile[] = [
  {
    id: "pet-luna",
    pawfindsId: "PF-8421",
    ownerId: "demo-owner",
    name: "Luna",
    species: "perro",
    breed: "Golden Retriever",
    sex: "hembra",
    ageLabel: "3 años",
    size: "grande",
    weightKg: 28,
    colorAndMarks: "Manto dorado claro, pequeña mancha blanca en el pecho.",
    photoUrl: lunaPhoto,
    status: "safe",
    planTier: "live_gps",
    createdAt: "2025-02-14T10:00:00.000Z",
    updatedAt: new Date().toISOString(),
    secretVerificationMark: "Tiene una pequeña mancha blanca bajo la pata delantera derecha.",
    qrPublicEnabled: true,
    qrEmergencyMode: false,
    emergency: {
      temperament: "Cariñosa, sociable y tranquila.",
      approachNotes: "Acércate despacio y ofrécele la mano para olfatear.",
      allergies: ["Polen"],
      medications: [],
      medicalConditions: "Piel sensible en temporada seca.",
      vetName: "Clínica Huellas La Ceja",
      vetPhone: "+57 604 555 0184",
      emergencyContactName: "Valentina",
      emergencyContactPhone: "+57 300 555 8421",
    },
    healthReminders: [
      {
        id: "reminder-luna-vaccine",
        type: "vaccine",
        title: "Refuerzo anual de vacuna",
        dueDate: "2027-01-12",
        completed: false,
      },
    ],
    guardians: [
      { id: "guardian-luna-owner", name: "Valentina Ríos", role: "OWNER", contact: "+57 300 555 8421", status: "ACTIVE" },
      { id: "guardian-luna-caregiver", name: "Mateo Ríos", role: "CAREGIVER", contact: "+57 301 555 8421", status: "ACTIVE" },
    ],
    credentials: [
      { id: "credential-luna-qr", type: "qr_digital", code: "PF-8421", label: "QR digital", status: "active", activatedAt: "2025-02-14T10:00:00.000Z" },
      { id: "credential-luna-chip", type: "microchip", code: "985141000842100", label: "Microchip", status: "active", activatedAt: "2025-02-14T10:00:00.000Z" },
    ],
    gpsDevice: {
      id: "gps-luna",
      provider: "PawFinds",
      model: "Live Mini",
      serialOrImei: "PF-GPS-8421",
      status: "online",
      mode: "saver",
      batteryPct: 86,
      signalStrength: "alta",
      lastLat: 6.0302,
      lastLng: -75.4316,
      lastSeenAt: new Date().toISOString(),
      safeZone: {
        enabled: true,
        name: "Casa · La Ceja",
        centerLat: 6.0302,
        centerLng: -75.4316,
        radiusMeters: 350,
      },
    },
  },
  {
    id: "pet-milo",
    pawfindsId: "PF-3194",
    ownerId: "demo-owner",
    name: "Milo",
    species: "gato",
    breed: "Mestizo",
    sex: "macho",
    ageLabel: "2 años",
    size: "pequeno",
    weightKg: 4.5,
    colorAndMarks: "Atigrado gris con patitas y barbilla blancas.",
    photoUrl: miloPhoto,
    status: "safe",
    planTier: "free",
    createdAt: "2025-03-20T10:00:00.000Z",
    updatedAt: new Date().toISOString(),
    secretVerificationMark: "Tiene una pequeña muesca en la oreja izquierda.",
    qrPublicEnabled: true,
    qrEmergencyMode: false,
    emergency: {
      temperament: "Asustadizo con personas nuevas; se calma en un espacio tranquilo.",
      approachNotes: "No lo persigas ni intentes cargarlo. Siéntate cerca y háblale suave.",
      allergies: [],
      medications: [],
      medicalConditions: "",
      vetName: "",
      vetPhone: "",
      emergencyContactName: "Valentina",
      emergencyContactPhone: "+57 300 555 8421",
    },
    healthReminders: [
      {
        id: "reminder-milo-deworming",
        type: "deworming",
        title: "Desparasitación",
        dueDate: "2027-01-22",
        completed: false,
      },
    ],
    guardians: [
      { id: "guardian-milo-owner", name: "Valentina Ríos", role: "OWNER", contact: "+57 300 555 8421", status: "ACTIVE" },
    ],
    credentials: [
      { id: "credential-milo-qr", type: "qr_digital", code: "PF-3194", label: "QR digital", status: "active", activatedAt: "2025-03-20T10:00:00.000Z" },
    ],
  },
];

function clonePets(pets: PetProfile[]): PetProfile[] {
  return pets.map((pet) => ({
    ...pet,
    emergency: { ...pet.emergency, allergies: [...pet.emergency.allergies], medications: [...pet.emergency.medications] },
    healthReminders: pet.healthReminders.map((reminder) => ({ ...reminder })),
    guardians: pet.guardians.map((guardian) => ({ ...guardian })),
    credentials: pet.credentials.map((credential) => ({ ...credential })),
    ...(pet.gpsDevice ? { gpsDevice: { ...pet.gpsDevice, safeZone: { ...pet.gpsDevice.safeZone } } } : {}),
    ...(pet.sightings ? { sightings: pet.sightings.map((sighting) => ({ ...sighting })) } : {}),
    ...(pet.activeRescue
      ? { activeRescue: { ...pet.activeRescue, searchedZones: pet.activeRescue.searchedZones.map((zone) => ({ ...zone })) } }
      : {}),
  }));
}

function storageAvailable(): boolean {
  return typeof window !== "undefined";
}

function readPets(): PetProfile[] {
  if (!storageAvailable()) return clonePets(demoPets);
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(PETS_STORAGE_KEY);
  } catch (error) {
    throw new Error("No se pudieron leer las mascotas guardadas.", { cause: error });
  }
  if (raw === null) {
    const initial = clonePets(demoPets);
    writePets(initial);
    return initial;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("El formato guardado no es una lista.");
    return parsed as PetProfile[];
  } catch (error) {
    throw new Error("Los datos guardados de mascotas no son válidos.", { cause: error });
  }
}

function writePets(pets: PetProfile[]): void {
  if (!storageAvailable()) throw new Error("La persistencia de mascotas solo está disponible en el navegador.");
  try {
    window.localStorage.setItem(PETS_STORAGE_KEY, JSON.stringify(pets));
    window.dispatchEvent(new CustomEvent(PETS_CHANGE_EVENT));
  } catch (error) {
    throw new Error("No se pudieron guardar los cambios de mascotas.", { cause: error });
  }
}

function makeId(prefix: string): string {
  const suffix = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function makePawfindsId(pets: PetProfile[]): string {
  let candidate: string;
  do {
    candidate = `PF-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (pets.some((pet) => pet.pawfindsId === candidate));
  return candidate;
}

export async function listPets(): Promise<PetProfile[]> {
  return clonePets(readPets());
}

export async function getPetById(id: string): Promise<PetProfile | undefined> {
  return readPets().find((pet) => pet.id === id);
}

export async function getPetByPawfindsId(pawfindsId: string): Promise<PetProfile | undefined> {
  return readPets().find((pet) => pet.pawfindsId === pawfindsId);
}

export async function createPet(input: CreatePetInput): Promise<PetProfile> {
  const pets = readPets();
  const now = new Date().toISOString();
  const pawfindsId = makePawfindsId(pets);
  const pet: PetProfile = {
    id: makeId("pet"),
    pawfindsId,
    ownerId: input.ownerId ?? "demo-owner",
    name: input.name.trim(),
    species: input.species,
    breed: input.breed ?? "",
    sex: input.sex ?? "desconocido",
    ageLabel: input.ageLabel ?? "",
    size: input.size ?? "mediano",
    ...(input.weightKg !== undefined ? { weightKg: input.weightKg } : {}),
    colorAndMarks: input.colorAndMarks ?? "",
    photoUrl: input.photoUrl ?? lunaPhoto,
    status: input.status ?? "safe",
    planTier: input.planTier ?? "free",
    createdAt: now,
    updatedAt: now,
    secretVerificationMark: input.secretVerificationMark ?? "",
    qrPublicEnabled: input.qrPublicEnabled ?? true,
    qrEmergencyMode: input.qrEmergencyMode ?? false,
    emergency: {
      temperament: input.emergency?.temperament ?? "",
      approachNotes: input.emergency?.approachNotes ?? "",
      allergies: input.emergency?.allergies ?? [],
      medications: input.emergency?.medications ?? [],
      medicalConditions: input.emergency?.medicalConditions ?? "",
      vetName: input.emergency?.vetName ?? "",
      vetPhone: input.emergency?.vetPhone ?? "",
      emergencyContactName: input.emergency?.emergencyContactName ?? "",
      emergencyContactPhone: input.emergency?.emergencyContactPhone ?? "",
    },
    healthReminders: input.healthReminders ?? [],
    guardians: [{
      id: makeId("guardian"),
      name: input.emergency?.emergencyContactName || "Dueño principal",
      role: "OWNER",
      contact: input.emergency?.emergencyContactPhone ?? "",
      status: "ACTIVE",
    }],
    credentials: [{
      id: makeId("credential"),
      type: "qr_digital",
      code: pawfindsId,
      label: "QR digital",
      status: "active",
      activatedAt: now,
    }],
    ...(input.gpsDevice ? { gpsDevice: input.gpsDevice } : {}),
    ...(input.activeRescue ? { activeRescue: input.activeRescue } : {}),
  };
  pets.push(pet);
  writePets(pets);
  return pet;
}

export async function updatePet(id: string, updates: Partial<Omit<PetProfile, "id" | "pawfindsId" | "createdAt">>): Promise<PetProfile> {
  const pets = readPets();
  const index = pets.findIndex((pet) => pet.id === id);
  if (index < 0) throw new Error(`No se encontró la mascota ${id}.`);
  const current = pets[index]!;
  const updated: PetProfile = { ...current, ...updates, id: current.id, pawfindsId: current.pawfindsId, createdAt: current.createdAt, updatedAt: new Date().toISOString() };
  pets[index] = updated;
  writePets(pets);
  return updated;
}

export async function deletePet(id: string): Promise<void> {
  const pets = readPets();
  const remaining = pets.filter((pet) => pet.id !== id);
  if (remaining.length === pets.length) throw new Error(`No se encontró la mascota ${id}.`);
  writePets(remaining);
}

export async function toggleLostStatus(id: string): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  return updatePet(id, { status: pet.status === "lost" ? "safe" : "lost" });
}

export async function addCredential(id: string, credential: Omit<PetCredential, "id" | "activatedAt">): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  return updatePet(id, {
    credentials: [...pet.credentials, { ...credential, id: makeId("credential"), activatedAt: new Date().toISOString() }],
  });
}

export async function linkGpsDevice(id: string, gpsDevice: Omit<PetGpsDevice, "id">): Promise<PetProfile> {
  return updatePet(id, { gpsDevice: { ...gpsDevice, id: makeId("gps") } });
}

export async function addGuardian(id: string, guardian: Omit<PetGuardian, "id">): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  return updatePet(id, { guardians: [...pet.guardians, { ...guardian, id: makeId("guardian") }] });
}

export async function addHealthReminder(id: string, reminder: Omit<PetHealthReminder, "id">): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  return updatePet(id, { healthReminders: [...pet.healthReminders, { ...reminder, id: makeId("reminder") }] });
}

export async function toggleHealthReminder(id: string, reminderId: string): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  if (!pet.healthReminders.some((reminder) => reminder.id === reminderId)) {
    throw new Error(`No se encontró el recordatorio ${reminderId}.`);
  }
  return updatePet(id, {
    healthReminders: pet.healthReminders.map((reminder) =>
      reminder.id === reminderId ? { ...reminder, completed: !reminder.completed } : reminder,
    ),
  });
}

async function requirePet(id: string): Promise<PetProfile> {
  const pet = await getPetById(id);
  if (!pet) throw new Error(`No se encontró la mascota ${id}.`);
  return pet;
}

export async function activateRescue(id: string): Promise<PetProfile> {
  const pet = await requirePet(id);
  return updatePet(id, {
    status: "lost",
    qrEmergencyMode: true,
    activeRescue: {
      startedAt: new Date().toISOString(),
      stage: "signal_received",
      operatorName: "Central PawFinds",
      searchedZones: [],
    },
    ...(pet.gpsDevice ? { gpsDevice: { ...pet.gpsDevice, mode: "rescue_live" } } : {}),
  });
}

export async function resolveRescue(id: string): Promise<PetProfile> {
  const pet = await requirePet(id);
  const gps = pet.gpsDevice;
  return updatePet(id, {
    status: "safe",
    qrEmergencyMode: false,
    ...(pet.activeRescue ? { activeRescue: { ...pet.activeRescue, stage: "reunited" } } : {}),
    ...(gps
      ? {
          gpsDevice: {
            ...gps,
            mode: "saver",
            lastLat: gps.safeZone.centerLat,
            lastLng: gps.safeZone.centerLng,
            lastSeenAt: new Date().toISOString(),
          },
        }
      : {}),
  });
}

/** Demo: moves the collar just outside the safe zone and advances the rescue one stage. */
export async function simulateZoneExit(id: string): Promise<PetProfile> {
  const pet = await requirePet(id);
  const gps = pet.gpsDevice;
  if (!gps || !pet.activeRescue) throw new Error("Se necesita un collar GPS y el Modo Rescate activo.");
  const stages = ["signal_received", "operator_assigned", "network_alerted", "active_search"] as const;
  const current = stages.findIndex((stage) => stage === pet.activeRescue?.stage);
  const metersNorth = gps.safeZone.radiusMeters * 1.4;
  return updatePet(id, {
    activeRescue: { ...pet.activeRescue, stage: stages[Math.min(current + 1, stages.length - 1)]! },
    gpsDevice: {
      ...gps,
      lastLat: gps.safeZone.centerLat + metersNorth / 111_320,
      lastLng: gps.safeZone.centerLng + metersNorth / 222_640,
      lastSeenAt: new Date().toISOString(),
    },
  });
}

export async function addSearchedZone(id: string, label: string, markedBy: string): Promise<PetProfile> {
  const pet = await requirePet(id);
  if (!pet.activeRescue) throw new Error("No hay un rescate activo para esta mascota.");
  return updatePet(id, {
    activeRescue: {
      ...pet.activeRescue,
      searchedZones: [
        ...pet.activeRescue.searchedZones,
        { id: makeId("zone"), label: label.trim(), note: "", markedBy, markedAt: new Date().toISOString() },
      ],
    },
  });
}

/** Stores a finder's report and, during a rescue, mirrors it in the rescue activity. */
export async function reportSighting(id: string, input: Omit<PetSighting, "id" | "reportedAt">): Promise<PetProfile> {
  const pet = await requirePet(id);
  const reportedAt = new Date().toISOString();
  const placeText = input.placeText.trim();
  const sighting: PetSighting = { ...input, placeText, note: input.note.trim(), phone: input.phone.trim(), id: makeId("sighting"), reportedAt };
  const rescue = pet.status === "lost" ? pet.activeRescue : undefined;
  return updatePet(id, {
    sightings: [sighting, ...(pet.sightings ?? [])],
    ...(rescue
      ? {
          activeRescue: {
            ...rescue,
            searchedZones: [
              ...rescue.searchedZones,
              { id: makeId("zone"), label: `Avistamiento: ${placeText || "ubicación GPS compartida"}`, note: sighting.note, markedBy: "Reporte desde el QR", markedAt: reportedAt },
            ],
          },
        }
      : {}),
  });
}
