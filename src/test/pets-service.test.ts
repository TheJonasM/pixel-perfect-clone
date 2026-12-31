import { beforeEach, describe, expect, it } from "vitest";
import {
  activateRescue,
  addHealthReminder,
  addSearchedZone,
  getPetById,
  resolveRescue,
  simulateZoneExit,
  createPet,
  listPets,
  toggleHealthReminder,
  toggleLostStatus,
} from "@/services/petsService";

describe("pets service", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, String(value)),
        removeItem: (key: string) => values.delete(key),
        clear: () => values.clear(),
      },
    });
  });

  it("seeds demo pets and creates an identity with an owner and active QR", async () => {
    await expect(listPets()).resolves.toMatchObject([
      { name: "Luna", pawfindsId: "PF-8421" },
      { name: "Milo", pawfindsId: "PF-3194" },
    ]);

    const pet = await createPet({ name: "Nube", species: "gato" });
    expect(pet.pawfindsId).toMatch(/^PF-\d{4}$/);
    expect(pet.credentials).toContainEqual(expect.objectContaining({
      type: "qr_digital",
      code: pet.pawfindsId,
      status: "active",
    }));
    expect(pet.guardians).toContainEqual(expect.objectContaining({ role: "OWNER", status: "ACTIVE" }));
    await expect(listPets()).resolves.toContainEqual(expect.objectContaining({ id: pet.id }));
  });

  it("updates lost status and health reminder completion", async () => {
    const pet = (await listPets())[0]!;
    const lostPet = await toggleLostStatus(pet.id);
    expect(lostPet.status).toBe("lost");

    const updated = await addHealthReminder(pet.id, {
      type: "grooming",
      title: "Cepillado",
      dueDate: "2027-02-01",
      completed: false,
    });
    const reminder = updated.healthReminders.find((item) => item.title === "Cepillado")!;
    await expect(toggleHealthReminder(pet.id, reminder.id)).resolves.toMatchObject({
      healthReminders: expect.arrayContaining([expect.objectContaining({ id: reminder.id, completed: true })]),
    });
  });

  it("runs a rescue from activation to reunion and persists it", async () => {
    await activateRescue("pet-luna");
    await addSearchedZone("pet-luna", "Parque principal", "Valentina");
    const moved = await simulateZoneExit("pet-luna");
    expect(moved.activeRescue?.stage).toBe("operator_assigned");
    expect(moved.gpsDevice?.lastLat).toBeGreaterThan(moved.gpsDevice!.safeZone.centerLat);

    await resolveRescue("pet-luna");
    await expect(getPetById("pet-luna")).resolves.toMatchObject({
      status: "safe",
      qrEmergencyMode: false,
      activeRescue: { stage: "reunited", searchedZones: [{ label: "Parque principal" }] },
      gpsDevice: { mode: "saver" },
    });
  });
});
