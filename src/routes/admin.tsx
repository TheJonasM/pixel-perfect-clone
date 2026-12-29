import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administración — PawFinds" }] }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <ComingSoonPage
      title="Administración"
      description="Las herramientas de administración estarán disponibles en una fase posterior."
    />
  );
}
