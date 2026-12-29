export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  status: "ACTIVE";
}

export interface UserSession {
  uid: string;
}

export interface StoredAccount {
  profile: UserProfile;
  password: string;
}
