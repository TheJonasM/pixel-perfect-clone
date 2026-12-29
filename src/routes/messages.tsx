import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/messages")({
  head: () => ({ meta: [{ title: "Mensajes — PawFinds" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  return (
    <ComingSoonPage
      title="Mensajes"
      description="La coordinación de mensajes entre personas de la comunidad estará disponible próximamente."
    />
  );
}
