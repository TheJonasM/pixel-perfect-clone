import { queryOptions } from "@tanstack/react-query";
import { CENTER, PINS } from "./data";

export function distanceKm(lat: number, lng: number, from: [number, number] = CENTER) {
  const R = 6371, toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(lat - from[0]), dLng = toR(lng - from[1]);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(from[0])) * Math.cos(toR(lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `hace ${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} días`;
}

export const reportsQuery = () =>
  queryOptions({
    queryKey: ["reports"],
    queryFn: async () => PINS,
  });

export const reportQuery = (id: string) =>
  queryOptions({
    queryKey: ["report", id],
    queryFn: async () => PINS.find((pin) => pin.id === id) ?? null,
  });

export const myReportsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["my-reports", userId],
    queryFn: async () => PINS.filter((pin) => pin.ownerId === userId),
  });

export async function shareReport(id: string, title: string) {
  const url = `${window.location.origin}/alerts/${id}`;
  try {
    if (navigator.share) { await navigator.share({ title: `${title} — PawFinds`, url }); return "shared"; }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "cancelled";
  }
}
