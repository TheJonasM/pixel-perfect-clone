import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [{ title: "Notificaciones — PawFinds" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  return (
    <ComingSoonPage
      title="Notificaciones"
      description="Pronto recibirás novedades sobre alertas y actividad importante de tu comunidad."
    />
  );
}
