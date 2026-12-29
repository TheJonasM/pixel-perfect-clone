import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Acceso — PawFinds" }] }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <ComingSoonPage
      title="Acceso"
      description="El acceso a tu cuenta estará disponible próximamente. Por ahora puedes explorar el radar y las alertas."
    />
  );
}
