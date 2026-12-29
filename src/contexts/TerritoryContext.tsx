import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_TERRITORY_ID, MOCK_TERRITORIES, type Territory } from "@/data/mockTerritories";
import type { Coordinates } from "@/types/alerts";

export const TERRITORY_STORAGE_KEY = "pawfinds:v1:territory";

interface TerritoryContextValue {
  territory: Territory;
  userCoordinates: Coordinates | null;
  chooseTerritory: (id: string) => void;
  locationStatus: LocationStatus;
  requestLocation: (automatic?: boolean) => void;
}

export type LocationStatus = "idle" | "requesting" | "available" | "denied" | "failed" | "unavailable";
const PERMISSION_DENIED = 1;

const TerritoryContext = createContext<TerritoryContextValue | null>(null);

export function TerritoryProvider({ children }: { children: ReactNode }) {
  const [territoryId, setTerritoryId] = useState(DEFAULT_TERRITORY_ID);
  const [locationOverride, setLocationOverride] = useState<Coordinates | null>(null);
  const [userCoordinates, setUserCoordinates] = useState<Coordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [ready, setReady] = useState(false);
  const automaticRequestStarted = useRef(false);

  useEffect(() => {
    try {
      const savedId = localStorage.getItem(TERRITORY_STORAGE_KEY);
      if (savedId && MOCK_TERRITORIES.some((item) => item.id === savedId)) setTerritoryId(savedId);
    } catch (error) {
      console.error("No se pudo leer el territorio guardado.", error);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(TERRITORY_STORAGE_KEY, territoryId);
    } catch (error) {
      console.error("No se pudo guardar el territorio seleccionado.", error);
    }
  }, [ready, territoryId]);

  const territory = useMemo(() => {
    const selected = MOCK_TERRITORIES.find((item) => item.id === territoryId) ?? MOCK_TERRITORIES[0]!;
    if (!locationOverride) return selected;
    return {
      ...selected,
      id: "current-location",
      name: "Mi ubicación",
      municipality: "Ubicación actual",
      center: locationOverride,
    };
  }, [locationOverride, territoryId]);

  const chooseTerritory = useCallback((id: string) => {
    if (!MOCK_TERRITORIES.some((item) => item.id === id)) return;
    setLocationOverride(null);
    setTerritoryId(id);
  }, []);

  const requestLocation = useCallback((automatic = false) => {
    if (automatic) {
      if (automaticRequestStarted.current) return;
      automaticRequestStarted.current = true;
    }
    if (!navigator.geolocation) {
      setLocationStatus("unavailable");
      return;
    }
    setLocationStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = { lat: coords.latitude, lng: coords.longitude };
        setUserCoordinates(coordinates);
        setLocationOverride(coordinates);
        setLocationStatus("available");
      },
      (error) => {
        setLocationStatus(error.code === PERMISSION_DENIED ? "denied" : "failed");
      },
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 60_000 },
    );
  }, []);

  const value = useMemo<TerritoryContextValue>(() => ({
    territory,
    userCoordinates,
    chooseTerritory,
    locationStatus,
    requestLocation,
  }), [chooseTerritory, locationStatus, requestLocation, territory, userCoordinates]);

  return <TerritoryContext.Provider value={value}>{children}</TerritoryContext.Provider>;
}

export function useTerritory() {
  const context = useContext(TerritoryContext);
  if (!context) throw new Error("useTerritory debe usarse dentro de TerritoryProvider.");
  return context;
}
