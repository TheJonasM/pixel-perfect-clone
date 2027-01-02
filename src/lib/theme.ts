import { useEffect, useState } from "react";

export const THEME_STORAGE_KEY = "pawfinds:v1:theme";
const THEME_CHANGE_EVENT = "pawfinds:theme-change";

export function setDarkTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch (error) {
    console.error("No se pudo guardar la preferencia de tema.", error);
  }
}

/** Current theme as applied to the document, shared by every control that changes it. */
export function useDarkTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);
  return dark;
}
