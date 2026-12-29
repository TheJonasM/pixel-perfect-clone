import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/community")({
  head: () => ({ meta: [{ title: "Comunidad — PawFinds" }] }),
  component: CommunityPage,
});

function CommunityPage() {
  return (
    <ComingSoonPage
      title="Comunidad"
      description="Muy pronto podrás conectar con personas rescatistas, voluntarias y refugios de tu zona."
    />
  );
}
