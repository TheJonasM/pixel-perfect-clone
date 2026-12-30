import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/report")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search["lat"] === "number" ? { lat: search["lat"] } : typeof search["lat"] === "string" ? { lat: Number(search["lat"]) } : {}),
    ...(typeof search["lng"] === "number" ? { lng: search["lng"] } : typeof search["lng"] === "string" ? { lng: Number(search["lng"]) } : {}),
  }),
  head: () => ({ meta: [{ title: "Reportar mascota — PawFinds" }] }),
  component: ReportPage,
});

function ReportPage() {
  const { lat, lng } = Route.useSearch();
  return (
    <ComingSoonPage
      title="Reportar una mascota"
      description={lat !== undefined && lng !== undefined
        ? `Punto prellenado: ${lat.toFixed(5)}, ${lng.toFixed(5)}. Estamos preparando el formulario completo.`
        : "Estamos preparando una forma sencilla de publicar alertas y ayudar a más mascotas a volver a casa."}
    />
  );
}
