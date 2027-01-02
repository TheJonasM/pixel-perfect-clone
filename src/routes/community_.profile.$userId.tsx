import { createFileRoute } from "@tanstack/react-router";
import { CommunityProfileView } from "@/components/community/CommunityProfileView";

// The trailing underscore keeps this page out of the feed layout while sharing its URL prefix.
export const Route = createFileRoute("/community_/profile/$userId")({
  head: () => ({ meta: [{ title: "Perfil de Comunidad — PawFinds" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { userId } = Route.useParams();
  return <CommunityProfileView key={userId} userId={userId} />;
}
