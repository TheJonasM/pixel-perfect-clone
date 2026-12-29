import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_TERRITORY_ID, MOCK_TERRITORIES, type Territory } from "@/data/mockTerritories";
import type { Coordinates } from "@/types/alerts";

export const TERRITORY_STORAGE_KEY = "pawfinds:v1:territory";

interface TerritoryContextValue {
  territory: Territory;
  chooseTerritory: (id: string) => void;
  useCoordinates: (coordinates: Coordinates) => void;
}

const TerritoryContext = createContext<TerritoryContextValue | null>(null);

export function TerritoryProvider({ children }: { children: ReactNode }) {
  const [territoryId, setTerritoryId] = useState(DEFAULT_TERRITORY_ID);
  const [locationOverride, setLocationOverride] = useState<Coordinates | null>(null);
  const [ready, setReady] = useState(false);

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
      name: "Tu ubicación",
      municipality: "Ubicación actual",
      center: locationOverride,
    };
  }, [locationOverride, territoryId]);

  const value = useMemo<TerritoryContextValue>(() => ({
    territory,
    chooseTerritory: (id) => {
      if (!MOCK_TERRITORIES.some((item) => item.id === id)) return;
      setLocationOverride(null);
      setTerritoryId(id);
    },
    useCoordinates: (coordinates) => setLocationOverride(coordinates),
  }), [territory]);

  return <TerritoryContext.Provider value={value}>{children}</TerritoryContext.Provider>;
}

export function useTerritory() {
  const context = useContext(TerritoryContext);
  if (!context) throw new Error("useTerritory debe usarse dentro de TerritoryProvider.");
  return context;
}
