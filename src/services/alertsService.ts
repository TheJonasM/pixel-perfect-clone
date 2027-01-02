import { MOCK_ALERTS } from "@/data/mockAlerts";
import type { AlertStatus, PetAlert, ReviewStatus } from "@/types/alerts";

const ALERT_STATUS_KEY = "pawfinds:v1:alert-status";
const SUBMITTED_ALERTS_KEY = "pawfinds:v1:submitted-alerts";
const SIGHTINGS_KEY = "pawfinds:v1:community-sightings";
const SUSPICIOUS_REPORTS_KEY = "pawfinds:v1:suspicious-alert-reports";
const CONTACT_REQUESTS_KEY = "pawfinds:v1:safe-contact-requests";
const REVIEW_STATUS_KEY = "pawfinds:v1:alert-review";
export const ALERTS_CHANGE_EVENT = "pawfinds:alerts-changed";

export type CreateAlertInput = Omit<PetAlert, "id" | "createdAt" | "updates">;

export interface CommunitySighting {
  id: string;
  alertId: string;
  location: string;
  approximateTime: string;
  description: string;
  createdAt: string;
  reviewStatus: "pending";
  reporterId?: string;
}

export type SuspiciousReportReason =
  | "Posible estafa / extorsión"
  | "Foto falsa o de internet"
  | "Venta encubierta"
  | "Caso ya resuelto";

interface AlertStatusOverride {
  alertId: string;
  status: "found";
  updatedAt: string;
}

interface AlertReviewOverride {
  alertId: string;
  reviewStatus: ReviewStatus;
  updatedAt: string;
}

export interface SuspiciousAlertReport {
  id: string;
  alertId: string;
  reason: SuspiciousReportReason;
  createdAt: string;
  reporterId?: string;
}

interface SafeContactRequest {
  id: string;
  alertId: string;
  requesterId: string;
  createdAt: string;
}

function readRecords<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(key);
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`No se pudo leer el almacenamiento local de alertas (${key}).`, { cause: error });
  }
  if (!Array.isArray(parsed)) throw new Error(`El almacenamiento local de alertas (${key}) no tiene un formato válido.`);
  return parsed as T[];
}

function writeRecords<T>(key: string, records: T[]) {
  if (typeof window === "undefined") throw new Error("Esta acción solo está disponible en el navegador.");
  window.localStorage.setItem(key, JSON.stringify(records));
}

function notifyAlertsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(ALERTS_CHANGE_EVENT));
}

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function distanceKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function getAlertPublicCoordinates(
  alert: Pick<PetAlert, "coordinates" | "locationPrivacy" | "publicCoordinates">,
) {
  return alert.locationPrivacy === "approximate"
    ? alert.publicCoordinates ?? alert.coordinates
    : alert.coordinates;
}

export async function getAlerts(): Promise<PetAlert[]> {
  const overrides = readRecords<AlertStatusOverride>(ALERT_STATUS_KEY);
  const submittedAlerts = readRecords<PetAlert>(SUBMITTED_ALERTS_KEY);
  const reviews = readRecords<AlertReviewOverride>(REVIEW_STATUS_KEY);
  return [...MOCK_ALERTS, ...submittedAlerts].map((alert) => ({
    ...alert,
    status: overrides.find((item) => item.alertId === alert.id)?.status ?? alert.status,
    reviewStatus: reviews.find((item) => item.alertId === alert.id)?.reviewStatus ?? alert.reviewStatus,
    updates: [...alert.updates],
  }));
}

/** Alertas visibles en las listas públicas: las rechazadas por operación no se publican. */
export async function getPublicAlerts(): Promise<PetAlert[]> {
  return (await getAlerts()).filter((alert) => alert.reviewStatus !== "rejected");
}

export async function setAlertReviewStatus(alertId: string, reviewStatus: ReviewStatus): Promise<void> {
  const others = readRecords<AlertReviewOverride>(REVIEW_STATUS_KEY).filter((item) => item.alertId !== alertId);
  writeRecords(REVIEW_STATUS_KEY, [...others, { alertId, reviewStatus, updatedAt: new Date().toISOString() }]);
  notifyAlertsChanged();
}

/** Cierre o reapertura hechos por operación, sin requerir ser quien publicó. */
export async function setAlertFoundByOps(alertId: string, found: boolean): Promise<void> {
  const others = readRecords<AlertStatusOverride>(ALERT_STATUS_KEY).filter((item) => item.alertId !== alertId);
  writeRecords(ALERT_STATUS_KEY, found ? [...others, { alertId, status: "found", updatedAt: new Date().toISOString() }] : others);
  notifyAlertsChanged();
}

export function listResolvedAlerts(): { alertId: string; updatedAt: string }[] {
  return readRecords<AlertStatusOverride>(ALERT_STATUS_KEY);
}

export function listSuspiciousAlertReports(): SuspiciousAlertReport[] {
  return readRecords<SuspiciousAlertReport>(SUSPICIOUS_REPORTS_KEY);
}

export async function createAlert(input: CreateAlertInput): Promise<PetAlert> {
  if (!input.userId) throw new Error("Inicia sesión para publicar una alerta.");
  if (!input.location.trim()) throw new Error("Agrega una zona o punto de referencia.");
  if (!input.photo.trim()) throw new Error("Agrega una foto de la mascota.");

  const alert: PetAlert = {
    ...input,
    id: newId("alert"),
    createdAt: new Date().toISOString(),
    updates: [],
  };
  writeRecords(SUBMITTED_ALERTS_KEY, [...readRecords<PetAlert>(SUBMITTED_ALERTS_KEY), alert]);
  notifyAlertsChanged();
  return alert;
}

export async function getAlertById(id: string): Promise<PetAlert | null> {
  const alerts = await getAlerts();
  return alerts.find((alert) => alert.id === id) ?? null;
}

export async function getAlertsByUser(uid: string): Promise<PetAlert[]> {
  return (await getAlerts()).filter((alert) => alert.userId === uid);
}

export async function createCommunitySighting(
  alertId: string,
  input: Pick<CommunitySighting, "location" | "approximateTime" | "description" | "reporterId">,
): Promise<CommunitySighting> {
  if (!await getAlertById(alertId)) throw new Error("No encontramos esta alerta.");
  const location = input.location.trim();
  const approximateTime = input.approximateTime.trim();
  const description = input.description.trim();
  if (!location || !approximateTime || !description) throw new Error("Completa la zona, la hora y la descripción.");

  const sighting: CommunitySighting = {
    id: newId("sighting"),
    alertId,
    location,
    approximateTime,
    description,
    createdAt: new Date().toISOString(),
    reviewStatus: "pending",
    ...(input.reporterId && { reporterId: input.reporterId }),
  };
  writeRecords(SIGHTINGS_KEY, [...readRecords<CommunitySighting>(SIGHTINGS_KEY), sighting]);
  return sighting;
}

export async function getCommunitySightings(alertId: string): Promise<CommunitySighting[]> {
  return readRecords<CommunitySighting>(SIGHTINGS_KEY)
    .filter((sighting) => sighting.alertId === alertId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function requestSafeContact(alertId: string, requesterId: string): Promise<SafeContactRequest> {
  if (!await getAlertById(alertId)) throw new Error("No encontramos esta alerta.");
  if (!requesterId.trim()) throw new Error("Inicia sesión para solicitar contacto seguro.");
  const request: SafeContactRequest = {
    id: newId("contact"),
    alertId,
    requesterId,
    createdAt: new Date().toISOString(),
  };
  writeRecords(CONTACT_REQUESTS_KEY, [...readRecords<SafeContactRequest>(CONTACT_REQUESTS_KEY), request]);
  return request;
}

export async function reportSuspiciousAlert(
  alertId: string,
  reason: SuspiciousReportReason,
  reporterId?: string,
): Promise<void> {
  if (!await getAlertById(alertId)) throw new Error("No encontramos esta alerta.");
  const report: SuspiciousAlertReport = {
    id: newId("report"),
    alertId,
    reason,
    createdAt: new Date().toISOString(),
    ...(reporterId && { reporterId }),
  };
  writeRecords(SUSPICIOUS_REPORTS_KEY, [...readRecords<SuspiciousAlertReport>(SUSPICIOUS_REPORTS_KEY), report]);
}

export async function markAlertFound(alertId: string, userId: string): Promise<PetAlert> {
  const alert = await getAlertById(alertId);
  if (!alert) throw new Error("No encontramos esta alerta.");
  if (!userId || alert.userId !== userId) throw new Error("Solo quien publicó la alerta puede marcarla como encontrada.");
  if (alert.status !== "found") {
    const overrides = readRecords<AlertStatusOverride>(ALERT_STATUS_KEY)
      .filter((item) => item.alertId !== alertId);
    writeRecords(ALERT_STATUS_KEY, [...overrides, { alertId, status: "found", updatedAt: new Date().toISOString() }]);
    notifyAlertsChanged();
  }
  return { ...alert, status: "found" as AlertStatus };
}
