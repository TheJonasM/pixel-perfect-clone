import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/donations")({
  head: () => ({ meta: [{ title: "Donaciones — PawFinds" }] }),
  component: DonationsPage,
});

function DonationsPage() {
  return (
    <ComingSoonPage
      title="Donaciones"
      description="Pronto podrás conocer iniciativas de apoyo para refugios y rescates de animales."
    />
  );
}
