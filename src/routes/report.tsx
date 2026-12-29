import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/report")({
  head: () => ({ meta: [{ title: "Reportar mascota — PawFinds" }] }),
  component: ReportPage,
});

function ReportPage() {
  return (
    <ComingSoonPage
      title="Reportar una mascota"
      description="Estamos preparando una forma sencilla de publicar alertas y ayudar a más mascotas a volver a casa."
    />
  );
}
