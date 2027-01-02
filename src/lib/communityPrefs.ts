import { useEffect, useState } from "react";

const PREFS_KEY = "pawfinds:v1:community:prefs";
const LEGACY_MUTE_KEY = "pawfinds:v1:community-muted";
export const COMMUNITY_PREFS_EVENT = "pawfinds:community-prefs";

export interface CommunityPrefs {
  reactionSounds: boolean;
  videoAutoplay: boolean;
  discreetMode: boolean;
  showOnlineStatus: boolean;
}

const DEFAULTS: CommunityPrefs = {
  reactionSounds: true,
  videoAutoplay: true,
  discreetMode: false,
  showOnlineStatus: true,
};

export function getCommunityPrefs(): CommunityPrefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<CommunityPrefs>) };
    return { ...DEFAULTS, reactionSounds: window.localStorage.getItem(LEGACY_MUTE_KEY) !== "1" };
  } catch (error) {
    console.error("No se pudieron leer las preferencias.", error);
    return DEFAULTS;
  }
}

export function setCommunityPrefs(changes: Partial<CommunityPrefs>) {
  const next = { ...getCommunityPrefs(), ...changes };
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("No se pudieron guardar las preferencias.", error);
  }
  window.dispatchEvent(new CustomEvent<CommunityPrefs>(COMMUNITY_PREFS_EVENT, { detail: next }));
}

export function useCommunityPrefs() {
  const [prefs, setPrefs] = useState(DEFAULTS);
  useEffect(() => {
    const refresh = () => setPrefs(getCommunityPrefs());
    refresh();
    window.addEventListener(COMMUNITY_PREFS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(COMMUNITY_PREFS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return prefs;
}
