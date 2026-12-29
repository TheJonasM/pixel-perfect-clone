import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [{ title: "Eventos — PawFinds" }] }),
  component: EventsPage,
});

function EventsPage() {
  return (
    <ComingSoonPage
      title="Eventos"
      description="Pronto podrás descubrir jornadas de adopción, encuentros y actividades de rescate."
    />
  );
}
