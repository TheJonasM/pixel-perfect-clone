export type AlertStatus = "lost" | "sighted" | "found";
export type Species = "dog" | "cat" | "other";
export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AlertUpdate {
  id: string;
  text: string;
  createdAt: string;
}

export interface PetAlert {
  id: string;
  userId?: string;
  status: AlertStatus;
  species: Species;
  reviewStatus: ReviewStatus;
  coordinates: Coordinates;
  name: string;
  description: string;
  location: string;
  photo: string;
  urgency: "low" | "medium" | "high" | "critical";
  createdAt: string;
  eventDate: string;
  authorName: string;
  updates: AlertUpdate[];
  breed?: string;
  approximateAge?: string;
  size?: "small" | "medium" | "large";
  distinctiveMarks?: string;
  temperament?: string;
  medicalInfo?: string;
  hasMicrochip?: boolean;
  additionalNotes?: string;
  locationPrivacy?: "exact" | "approximate";
  approxRadiusMeters?: number;
  publicCoordinates?: Coordinates;
}
