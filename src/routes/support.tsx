import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Centro de ayuda — PawFinds" }] }),
  component: SupportPage,
});

function SupportPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl rounded-3xl border bg-card p-8 shadow-soft">
        <h1 className="text-3xl font-extrabold">Centro de ayuda</h1>
        <p className="mt-3 text-muted-foreground">Escríbenos a <a className="font-bold text-primary" href="mailto:soporte@pawfinds.app">soporte@pawfinds.app</a> o pregunta a Rastro desde el botón flotante.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Volver al inicio</Link>
      </div>
    </AppShell>
  );
}
