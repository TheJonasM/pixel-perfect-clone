type LocalUser = {
  id: string;
  email: string;
  user_metadata?: { display_name?: string };
};

type LocalSession = { user: LocalUser };

function getLocalSession(): LocalSession | null {
  return null;
}

export function useSession(): {
  session: LocalSession | null;
  user: LocalUser | null;
  name: string;
  ready: true;
} {
  const session = getLocalSession();
  const user = session?.user ?? null;
  const name = user?.user_metadata?.display_name || user?.email.split("@")[0] || "";
  return { session, user, name, ready: true };
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}
