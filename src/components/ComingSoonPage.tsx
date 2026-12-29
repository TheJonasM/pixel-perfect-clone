import { Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

type ComingSoonPageProps = {
  title: string;
  description: string;
};

export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <AppShell>
      <div className="mx-auto flex min-h-[min(60vh,36rem)] max-w-2xl flex-col items-center justify-center text-center">
        <span className="glass rounded-full px-3 py-1.5 text-xs font-semibold text-violet">
          Próximamente
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-3 max-w-lg text-muted-foreground">{description}</p>
        <Link
          to="/radar"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Volver al radar
        </Link>
      </div>
    </AppShell>
  );
}
