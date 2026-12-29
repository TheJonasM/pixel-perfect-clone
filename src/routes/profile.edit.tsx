import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Editar perfil — PawFinds" }] }),
  component: EditProfilePage,
});

function EditProfilePage() {
  return (
    <ComingSoonPage
      title="Editar perfil"
      description="La edición de perfil estará disponible próximamente."
    />
  );
}
