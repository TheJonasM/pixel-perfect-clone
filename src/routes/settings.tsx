import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Ajustes — PawFinds" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <ComingSoonPage
      title="Ajustes"
      description="Pronto podrás administrar las preferencias de tu cuenta."
    />
  );
}
