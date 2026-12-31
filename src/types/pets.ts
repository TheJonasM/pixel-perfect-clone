export type PetSpecies = "perro" | "gato" | "otro";
export type PetSex = "macho" | "hembra" | "desconocido";
export type PetSize = "pequeno" | "mediano" | "grande";
export type PetStatus = "safe" | "lost" | "found";
export type PetPlanTier = "free" | "plus" | "live_gps";

export interface PetHealthReminder {
  id: string;
  type: "vaccine" | "deworming" | "medication" | "grooming";
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface PetGuardian {
  id: string;
  name: string;
  role: "OWNER" | "CO_OWNER" | "CAREGIVER" | "VETERINARIAN";
  contact: string;
  status: "ACTIVE" | "REVOKED";
}

export interface PetCredential {
  id: string;
  type: "qr_digital" | "qr_tag" | "nfc_tag" | "microchip";
  code: string;
  label: string;
  status: "active" | "lost" | "replaced";
  activatedAt: string;
}

export interface PetGpsDevice {
  id: string;
  provider: string;
  model: string;
  serialOrImei: string;
  status: "online" | "offline" | "unlinked";
  mode: "saver" | "rescue_live";
  batteryPct: number;
  signalStrength: "alta" | "media" | "baja";
  lastLat: number;
  lastLng: number;
  lastSeenAt: string;
  safeZone: {
    enabled: boolean;
    name: string;
    centerLat: number;
    centerLng: number;
    radiusMeters: number;
  };
}

export interface ActiveRescue {
  startedAt: string;
  stage:
    | "signal_received"
    | "operator_assigned"
    | "network_alerted"
    | "active_search"
    | "reunited";
  operatorName: string;
  searchedZones: {
    id: string;
    label: string;
    note: string;
    markedBy: string;
    markedAt: string;
  }[];
}

export interface PetSighting {
  id: string;
  placeText: string;
  note: string;
  phone: string;
  coordinates?: { lat: number; lng: number };
  reportedAt: string;
}

export interface PetProfile {
  id: string;
  pawfindsId: string;
  ownerId: string;
  name: string;
  species: PetSpecies;
  breed: string;
  sex: PetSex;
  ageLabel: string;
  size: PetSize;
  weightKg?: number;
  colorAndMarks: string;
  photoUrl: string;
  status: PetStatus;
  planTier: PetPlanTier;
  createdAt: string;
  updatedAt: string;
  secretVerificationMark: string;
  qrPublicEnabled: boolean;
  qrEmergencyMode: boolean;
  emergency: {
    temperament: string;
    approachNotes: string;
    allergies: string[];
    medications: string[];
    medicalConditions: string;
    vetName: string;
    vetPhone: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  };
  healthReminders: PetHealthReminder[];
  guardians: PetGuardian[];
  credentials: PetCredential[];
  gpsDevice?: PetGpsDevice;
  activeRescue?: ActiveRescue;
  sightings?: PetSighting[];
}
