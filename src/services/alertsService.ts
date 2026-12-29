import { MOCK_ALERTS } from "@/data/mockAlerts";
import type { PetAlert } from "@/types/alerts";

export async function getAlerts(): Promise<PetAlert[]> {
  return MOCK_ALERTS.map((alert) => ({ ...alert, updates: [...alert.updates] }));
}

export async function getAlertById(id: string): Promise<PetAlert | null> {
  const alert = MOCK_ALERTS.find((item) => item.id === id);
  return alert ? { ...alert, updates: [...alert.updates] } : null;
}

export async function getAlertsByUser(uid: string): Promise<PetAlert[]> {
  return MOCK_ALERTS.filter((alert) => alert.userId === uid)
    .map((alert) => ({ ...alert, updates: [...alert.updates] }));
}
