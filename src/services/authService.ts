import {
  getStoredAccounts,
  saveStoredAccounts,
  saveUserProfile,
  setSession,
  clearSession,
  SESSION_CHANGE_EVENT,
} from "@/services/userService";
import type { StoredAccount, UserProfile } from "@/types/user";

export { getCurrentUser, getSession, updateUserProfile } from "@/services/userService";

const DEMO_ACCOUNT: StoredAccount = {
  profile: {
    uid: "ceja-user-1",
    displayName: "Valentina Restrepo",
    email: "valentina@example.com",
    photoURL: "",
    status: "ACTIVE",
    phone: "",
    city: "La Ceja",
    country: "Colombia",
    communityRole: "Tutor",
    bio: "Coordinando rescates seguros y cuidando de los peludos de mi comunidad.",
    phonePrivate: true,
    verified: false,
  },
  password: "pawfinds123",
};

function accountsWithDemo(): StoredAccount[] {
  const accounts = getStoredAccounts();
  return accounts.some((account) => account.profile.email === DEMO_ACCOUNT.profile.email)
    ? accounts
    : [...accounts, DEMO_ACCOUNT];
}

function startSession(profile: UserProfile): UserProfile {
  saveUserProfile(profile);
  setSession({ uid: profile.uid });
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  return profile;
}

export async function signInWithGoogleMock(): Promise<UserProfile> {
  const accounts = accountsWithDemo();
  const profile: UserProfile = {
    uid: "google-demo-user",
    displayName: "Usuario de demostración",
    email: "google.demo@pawfinds.local",
    photoURL: "",
    status: "ACTIVE",
  };
  const existing = accounts.find((account) => account.profile.uid === profile.uid);
  saveStoredAccounts(existing ? accounts : [...accounts, { profile, password: "" }]);
  return startSession(existing?.profile ?? profile);
}

export async function signInWithEmailMock(email: string, password: string): Promise<UserProfile> {
  const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
  const accounts = accountsWithDemo();
  saveStoredAccounts(accounts);
  const account = accounts.find((item) => item.profile.email.toLocaleLowerCase("en-US") === normalizedEmail);
  if (!account || account.password !== password) {
    throw new Error("El correo o la contraseña no coinciden.");
  }
  return startSession(account.profile);
}

export async function signUpWithEmailMock(
  displayName: string,
  email: string,
  password: string,
): Promise<UserProfile> {
  const cleanName = displayName.trim();
  const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
  if (!cleanName) throw new Error("Escribe tu nombre completo.");
  if (password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");

  const accounts = accountsWithDemo();
  if (accounts.some((item) => item.profile.email.toLocaleLowerCase("en-US") === normalizedEmail)) {
    throw new Error("Ya existe una cuenta con ese correo.");
  }

  const profile: UserProfile = {
    uid: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    displayName: cleanName,
    email: normalizedEmail,
    photoURL: "",
    status: "ACTIVE",
  };
  saveStoredAccounts([...accounts, { profile, password }]);
  return startSession(profile);
}

export function signOut(): void {
  clearSession();
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}
