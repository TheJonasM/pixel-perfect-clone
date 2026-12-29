import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/volunteers")({
  head: () => ({ meta: [{ title: "Voluntarios — PawFinds" }] }),
  component: VolunteersPage,
});

function VolunteersPage() {
  return (
    <ComingSoonPage
      title="Voluntarios"
      description="Pronto podrás coordinarte con personas voluntarias que apoyan rescates en tu zona."
    />
  );
}
