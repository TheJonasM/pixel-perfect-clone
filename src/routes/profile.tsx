import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Perfil — PawFinds" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useSession();
  return user ? (
    <ComingSoonPage
      title="Tu perfil"
      description="La información de tu cuenta estará disponible próximamente."
    />
  ) : (
    <ComingSoonPage
      title="Tu perfil"
      description="Inicia sesión cuando el acceso esté disponible para administrar tu perfil."
    />
  );
}
