import { useEffect, useState } from "react";
import { getCurrentUser, SESSION_CHANGE_EVENT } from "@/services/userService";
import type { UserProfile } from "@/types/user";

export function useSession(): {
  user: UserProfile | null;
  name: string;
  ready: boolean;
} {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const refresh = () => {
      setUser(getCurrentUser());
      setReady(true);
    };
    refresh();
    window.addEventListener(SESSION_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SESSION_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return { user, name: user?.displayName ?? "", ready };
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}
