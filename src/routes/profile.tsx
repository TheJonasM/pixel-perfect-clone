import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PetPhoto } from "@/components/PetPhoto";
import { useSession } from "@/hooks/use-session";
import { signInWithGoogleMock, signOut } from "@/services/authService";
import { getAlertsByUser } from "@/services/alertsService";
import type { PetAlert } from "@/types/alerts";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Perfil — PawFinds" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, ready } = useSession();
  const [reports, setReports] = useState<PetAlert[]>([]);
  const [reportsError, setReportsError] = useState("");

  useEffect(() => {
    if (!user) {
      setReports([]);
      setReportsError("");
      return;
    }
    setReportsError("");
    let active = true;
    getAlertsByUser(user.uid).then((items) => {
      if (active) setReports(items);
    }).catch((error: unknown) => {
      console.error("No se pudieron cargar las alertas del perfil.", error);
      if (active) setReportsError("No se pudieron cargar tus reportes. Intenta de nuevo.");
    });
    return () => { active = false; };
  }, [user]);

  if (pathname !== "/profile") return <Outlet />;

  const googleLogin = async () => {
    try {
      const profile = await signInWithGoogleMock();
      toast.success(`¡Bienvenida/o, ${profile.displayName}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo iniciar sesión.");
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Tu cuenta</h1>
        {user && (
          <p className="mt-1 text-sm text-muted-foreground">
            {user.communityRole ?? "Tutor"}
            {user.city ? ` · ${user.city}${user.country ? `, ${user.country}` : ""}` : ""}
            {" · Coordina rescates de forma segura y mantén tu identidad actualizada."}
          </p>
        )}
        {!ready ? (
          <div className="mt-6 h-48 animate-pulse rounded-3xl bg-muted" />
        ) : !user ? (
          <section className="mt-6 rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
            <h2 className="text-xl font-bold">Inicia sesión para continuar</h2>
            <p className="mt-2 text-sm text-muted-foreground">Accede a tus reportes y mantén actualizada tu información.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/login" className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Iniciar sesión con cuenta</Link>
              <Link to="/login" search={{ mode: "register" }} className="rounded-xl border px-4 py-3 text-sm font-bold">Crear cuenta</Link>
              <button type="button" onClick={() => void googleLogin()} className="rounded-xl border px-4 py-3 text-sm font-bold">Continuar con Google</button>
            </div>
          </section>
        ) : (
          <>
            <section className="mt-6 flex flex-wrap items-center gap-4 rounded-3xl border bg-card p-6 shadow-soft">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-full bg-brand text-xl font-extrabold text-primary-foreground dark:text-navy">
                  {user.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">{user.displayName}</h2>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                <span className="mt-2 inline-flex rounded-full bg-mint/15 px-2.5 py-1 text-xs font-bold text-mint">Cuenta activa</span>
                {user.verified ? (
                  <span className="ml-2 mt-2 inline-flex rounded-full bg-violet/15 px-2.5 py-1 text-xs font-bold text-violet">Verificado ✓</span>
                ) : (
                  <Link to="/profile/edit" className="ml-2 mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    Verificar identidad
                  </Link>
                )}
              </div>
              <div className="flex gap-2">
                <Link to="/profile/edit" className="rounded-xl border px-3 py-2 text-sm font-bold">Editar perfil</Link>
                <button type="button" onClick={() => { signOut(); toast.success("Sesión cerrada."); void navigate({ to: "/profile" }); }}
                  className="rounded-xl bg-muted px-3 py-2 text-sm font-bold">Cerrar sesión</button>
              </div>
            </section>

            <Link to="/pets" className="mt-5 flex items-center justify-between rounded-3xl border bg-card p-5 shadow-soft transition hover:-translate-y-0.5">
              <div><h2 className="font-extrabold">Mis mascotas</h2><p className="mt-1 text-sm text-muted-foreground">Gestiona razas, edad, tamaño, señas particulares y placa QR/NFC.</p></div>
              <span className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">Abrir fichas</span>
            </Link>

            <section className="mt-8">
              <h2 className="text-xl font-extrabold">Mis alertas reportadas</h2>
              {reportsError ? (
                <p role="alert" className="mt-3 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">{reportsError}</p>
              ) : reports.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
                  Aún no tienes alertas reportadas. <Link to="/report" className="font-bold text-primary hover:underline">Crear un reporte</Link>
                </div>
              ) : (
                <div className="mt-4 grid gap-3">
                  {reports.map((alert) => (
                    <Link key={alert.id} to="/alerts/$id" params={{ id: alert.id }} className="flex items-center gap-3 rounded-2xl border bg-card p-3 transition hover:shadow-soft">
                      <PetPhoto src={alert.photo} alt="" className="h-14 w-14 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold">{alert.name}</div>
                        <div className="truncate text-sm text-muted-foreground">{alert.location} · {alert.status === "lost" ? "Perdida" : alert.status === "found" ? "Encontrada" : "Avistada"}</div>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${alert.reviewStatus === "approved" ? "bg-mint/15 text-mint" : alert.reviewStatus === "rejected" ? "bg-destructive/10 text-destructive" : "bg-amber/20 text-amber"}`}>
                        Revisión: {alert.reviewStatus === "approved" ? "Aprobada" : alert.reviewStatus === "rejected" ? "Rechazada" : "Pendiente"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
