import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Términos — PawFinds" }] }),
  component: () => (
    <AppShell>
      <article className="mx-auto max-w-2xl rounded-3xl border bg-card p-8 shadow-soft">
        <h1 className="text-3xl font-extrabold">Términos</h1>
        <p className="mt-3 text-muted-foreground">Esta versión utiliza datos locales de demostración. Toda coordinación de rescates debe realizarse con consentimiento y criterios de seguridad.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Volver</Link>
      </article>
    </AppShell>
  ),
});
