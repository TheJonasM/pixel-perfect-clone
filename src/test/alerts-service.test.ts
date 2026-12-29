import { describe, expect, it } from "vitest";
import { MOCK_ALERTS } from "@/data/mockAlerts";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import { getAlertById, getAlerts, getAlertsByUser } from "@/services/alertsService";

describe("mock alerts service", () => {
  it("provides twelve mock signals with the requested status counts and unique photos", async () => {
    const alerts = await getAlerts();
    const counts = alerts.reduce(
      (result, alert) => ({ ...result, [alert.status]: result[alert.status] + 1 }),
      { lost: 0, sighted: 0, found: 0 },
    );

    expect(alerts).toHaveLength(12);
    expect(counts).toEqual({ lost: 5, sighted: 4, found: 3 });
    expect(new Set(alerts.map((alert) => alert.photo)).size).toBe(12);
    expect(alerts.every((alert) => alert.coordinates.lat > 5.99 && alert.coordinates.lat < 6.06)).toBe(true);
    expect(MOCK_ALERTS).toHaveLength(12);
  });

  it("returns an alert by id and filters alerts by user", async () => {
    await expect(getAlertById("ceja-luna")).resolves.toMatchObject({ name: "Luna", status: "lost" });
    await expect(getAlertById("missing")).resolves.toBeNull();
    await expect(getAlertsByUser("ceja-user-1")).resolves.toMatchObject([{ id: "ceja-luna" }]);
  });

  it("provides a default demo city and global example territories", () => {
    expect(MOCK_TERRITORIES.find((territory) => territory.id === "la-ceja")).toMatchObject({
      center: { lat: 6.0268, lng: -75.4322 },
    });
    expect(MOCK_TERRITORIES.map((territory) => territory.name)).toEqual([
      "Todo el mundo", "La Ceja", "Rionegro", "El Retiro", "Medellín", "Bogotá",
      "Ciudad de México", "Buenos Aires", "Madrid", "Miami",
    ]);
  });
});
