import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AdminRouteGuard, GuardScreen } from "@/components/admin/AdminRouteGuard";
import { AdminShell } from "@/components/admin/AdminShell";
import { B2BView, EconomyView, RastroView, SecOpsView, SystemView, UsersView } from "@/components/admin/BridgeViews";
import { CasesOpsView } from "@/components/admin/CasesOpsView";
import { ModerationView } from "@/components/admin/ModerationView";
import { MyWorkView } from "@/components/admin/MyWorkView";
import { NAV_BLOCKS } from "@/components/admin/navigation";
import { OverviewView } from "@/components/admin/OverviewView";
import { SupportDeskView } from "@/components/admin/SupportDeskView";
import { AdminProvider, useAdmin, type AdminSearch } from "@/components/admin/useAdmin";
import type { AdminViewId } from "@/types/admin";

const VIEW_IDS = NAV_BLOCKS.flatMap((block) => block.items.map((item) => item.id));

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);
    const view = VIEW_IDS.find((id) => id === search["view"]);
    const filter = text(search["filter"]);
    const caseId = text(search["case"]);
    const item = text(search["item"]);
    return { ...(view ? { view } : {}), ...(filter ? { filter } : {}), ...(caseId ? { case: caseId } : {}), ...(item ? { item } : {}) };
  },
  head: () => ({
    meta: [
      { title: "PawFinds Core · Ops" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const VIEWS: Record<AdminViewId, () => React.JSX.Element> = {
  overview: OverviewView,
  mywork: MyWorkView,
  cases: CasesOpsView,
  support: SupportDeskView,
  moderation: ModerationView,
  b2b: B2BView,
  economy: EconomyView,
  users: UsersView,
  rastro: RastroView,
  secops: SecOpsView,
  system: SystemView,
};

function ActiveView() {
  const { view } = useAdmin();
  const View = VIEWS[view];
  return <View />;
}

function AdminPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  return (
    <AdminRouteGuard>
      <AdminProvider
        search={search}
        navigate={(next) => void navigate({ to: "/admin", search: next })}
        fallback={(error) => <GuardScreen>{error ?? "Cargando consola…"}</GuardScreen>}
      >
        <AdminShell>
          <ActiveView />
        </AdminShell>
      </AdminProvider>
    </AdminRouteGuard>
  );
}
