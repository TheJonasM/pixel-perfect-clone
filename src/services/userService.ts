import type { StoredAccount, UserProfile, UserSession } from "@/types/user";

export const SESSION_STORAGE_KEY = "pawfinds:v1:session";
export const USER_STORAGE_KEY = "pawfinds:v1:user";
export const ACCOUNTS_STORAGE_KEY = "pawfinds:v1:accounts";
export const SESSION_CHANGE_EVENT = "pawfinds:session-changed";

export type IdentityDocumentType = "cedula" | "passport" | "national-id";

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    throw new Error(`No se pudo leer la información local de PawFinds (${key}).`, { cause: error });
  }
}

export function getSession(): UserSession | null {
  return readJson<UserSession>(SESSION_STORAGE_KEY);
}

export function setSession(session: UserSession): void {
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

export function getCurrentUser(): UserProfile | null {
  const session = getSession();
  if (!session) return null;
  const profile = readJson<UserProfile>(USER_STORAGE_KEY);
  return profile?.uid === session.uid ? profile : null;
}

export function saveUserProfile(profile: UserProfile): void {
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
}

export function getStoredAccounts(): StoredAccount[] {
  return readJson<StoredAccount[]>(ACCOUNTS_STORAGE_KEY) ?? [];
}

export function saveStoredAccounts(accounts: StoredAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

export function updateUserProfile(
  data: Partial<Pick<UserProfile, "displayName" | "photoURL" | "phone" | "city" | "country" | "communityRole" | "bio" | "phonePrivate" | "verified">>,
): UserProfile {
  const currentUser = getCurrentUser();
  if (!currentUser) throw new Error("Inicia sesión para editar tu perfil.");
  const displayName = (data.displayName ?? currentUser.displayName).trim();
  if (!displayName) throw new Error("Escribe tu nombre para continuar.");

  const profile: UserProfile = {
    ...currentUser,
    ...data,
    displayName,
    photoURL: data.photoURL?.trim() ?? currentUser.photoURL,
  };
  saveUserProfile(profile);
  const accounts = getStoredAccounts().map((account) => (
    account.profile.uid === profile.uid ? { ...account, profile } : account
  ));
  saveStoredAccounts(accounts);
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  return profile;
}

export function completeDemoIdentityVerification(documentType: IdentityDocumentType): UserProfile {
  switch (documentType) {
    case "cedula":
    case "passport":
    case "national-id":
      return updateUserProfile({ verified: true });
    default: {
      const invalidDocumentType: never = documentType;
      throw new Error(`Tipo de documento no válido: ${invalidDocumentType}`);
    }
  }
}
