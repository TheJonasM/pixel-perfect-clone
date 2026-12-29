import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/organizations")({
  head: () => ({ meta: [{ title: "Organizaciones — PawFinds" }] }),
  component: OrganizationsPage,
});

function OrganizationsPage() {
  return (
    <ComingSoonPage
      title="Organizaciones"
      description="Pronto podrás encontrar refugios, fundaciones y organizaciones de cuidado animal."
    />
  );
}
