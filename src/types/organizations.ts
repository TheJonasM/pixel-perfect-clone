export type OrganizationCategory =
  | "veterinary"
  | "emergency_24h"
  | "shelter"
  | "grooming"
  | "daycare"
  | "pet_shop";

export type OrganizationBadge = "Aliado Verificado" | "Punto Seguro QR" | "PawFinds Select";

export interface Organization {
  id: string;
  name: string;
  category: OrganizationCategory;
  verified: boolean;
  isSafePoint: boolean;
  hasMicrochipReader: boolean;
  is24h: boolean;
  isOpenNow: boolean;
  rating: number;
  reviewsCount: number;
  distanceKm: number;
  address: string;
  neighborhood: string;
  phone: string;
  whatsapp: string;
  hoursText: string;
  services: string[];
  badge: OrganizationBadge;
  coordinates: { lat: number; lng: number };
  coverImage: string;
  description: string;
  responseTime: string;
}

export interface OrganizationBooking {
  id: string;
  organizationId: string;
  petId: string;
  petName: string;
  service: string;
  date: string;
  time: string;
  note: string;
  createdAt: string;
}

export interface PartnerApplication {
  id: string;
  radicado: string;
  businessName: string;
  legalName: string;
  category: OrganizationCategory;
  cityNeighborhood: string;
  address: string;
  website: string;
  logoDataUrl: string;
  taxId: string;
  legalRep: string;
  professionalCard: string;
  email: string;
  phone: string;
  documentName: string;
  openingHours: string;
  description: string;
  acceptedDeclaration: boolean;
  is24h: boolean;
  isSafePoint: boolean;
  hasMicrochipReader: boolean;
  createdAt: string;
}
