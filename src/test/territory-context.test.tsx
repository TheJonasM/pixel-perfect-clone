import { useEffect } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TerritoryProvider, useTerritory } from "@/contexts/TerritoryContext";

const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, "geolocation");
const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => null, setItem: () => {} },
  });
});

afterEach(() => {
  if (originalGeolocation) {
    Object.defineProperty(navigator, "geolocation", originalGeolocation);
  } else {
    Reflect.deleteProperty(navigator, "geolocation");
  }
  if (originalLocalStorage) {
    Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  } else {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
});

function LocationProbe() {
  const { territory, locationStatus, requestLocation } = useTerritory();
  useEffect(() => requestLocation(true), [requestLocation]);
  return <output>{`${territory.name}|${territory.center.lat}|${locationStatus}`}</output>;
}

describe("territory geolocation", () => {
  it("automatically centers on the granted browser location", async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: { latitude: 40.7128, longitude: -74.006, accuracy: 10 } as GeolocationCoordinates,
        timestamp: Date.now(),
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition,
        watchPosition: () => 0,
        clearWatch: () => {},
      } satisfies Geolocation,
    });

    render(<TerritoryProvider><LocationProbe /></TerritoryProvider>);

    await waitFor(() => expect(screen.getByText("Mi ubicación|40.7128|available")).toBeInTheDocument());
    expect(getCurrentPosition).toHaveBeenCalledOnce();
  });

  it("keeps the demo city usable when browser location is denied", async () => {
    const getCurrentPosition = vi.fn((_success: PositionCallback, error: PositionErrorCallback) => {
      error({ code: 1, message: "Permission denied" } as GeolocationPositionError);
    });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition,
        watchPosition: () => 0,
        clearWatch: () => {},
      } satisfies Geolocation,
    });

    render(<TerritoryProvider><LocationProbe /></TerritoryProvider>);

    await waitFor(() => expect(screen.getByText("La Ceja|6.0268|denied")).toBeInTheDocument());
  });
});
