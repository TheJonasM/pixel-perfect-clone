import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacidad — PawFinds" }] }),
  component: () => (
    <AppShell>
      <article className="mx-auto max-w-2xl rounded-3xl border bg-card p-8 shadow-soft">
        <h1 className="text-3xl font-extrabold">Privacidad</h1>
        <p className="mt-3 text-muted-foreground">PawFinds protege los datos de demostración almacenados localmente en este dispositivo. Conecta tu infraestructura real antes de publicar información personal.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Volver</Link>
      </article>
    </AppShell>
  ),
});
