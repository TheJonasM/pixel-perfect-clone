import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/pets")({
  head: () => ({ meta: [{ title: "Mis mascotas — PawFinds" }] }),
  component: PetsPage,
});

function PetsPage() {
  return (
    <ComingSoonPage
      title="Mis mascotas"
      description="Pronto podrás guardar y administrar la información de tus mascotas."
    />
  );
}
