export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  status: "ACTIVE";
  phone?: string;
  city?: string;
  country?: string;
  communityRole?: "Tutor" | "Voluntario" | "Rescatista" | "Veterinaria / Refugio";
  bio?: string;
  phonePrivate?: boolean;
  verified?: boolean;
}

export interface UserSession {
  uid: string;
}

export interface StoredAccount {
  profile: UserProfile;
  password: string;
}
