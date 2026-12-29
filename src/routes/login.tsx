import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { faEye, faEyeSlash, faPaw } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/AppShell";
import { signInWithEmailMock, signInWithGoogleMock, signUpWithEmailMock } from "@/services/authService";
import type { UserProfile } from "@/types/user";

type LoginMode = "login" | "register";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { mode?: LoginMode } =>
    search["mode"] === "register" ? { mode: "register" } : {},
  head: () => ({ meta: [{ title: "Acceso — PawFinds" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { mode: requestedMode } = Route.useSearch();
  const [mode, setMode] = useState<LoginMode>(requestedMode ?? "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const finish = async (action: () => Promise<UserProfile>) => {
    setError("");
    setBusy(true);
    try {
      const user = await action();
      toast.success(`¡Bienvenida/o, ${user.displayName}!`);
      await navigate({ to: "/profile" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo completar el acceso.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Escribe un correo electrónico válido.");
      return;
    }
    if (mode === "register") {
      if (!name.trim()) {
        setError("Escribe tu nombre completo.");
        return;
      }
      if (password.length < 6) {
        setError("La contraseña debe tener al menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Las contraseñas no coinciden.");
        return;
      }
      void finish(() => signUpWithEmailMock(name, email, password));
      return;
    }
    if (!password) {
      setError("Escribe tu contraseña.");
      return;
    }
    void finish(() => signInWithEmailMock(email, password));
  };

  const changeMode = (next: LoginMode) => {
    setMode(next);
    setError("");
    setPassword("");
    setConfirmPassword("");
    if (next === "register") void navigate({ to: "/login", search: { mode: "register" }, replace: true });
    else void navigate({ to: "/login", search: {}, replace: true });
  };

  return (
    <main className="min-h-screen bg-hero px-4 py-8">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-primary-foreground shadow-soft dark:text-navy"><Icon icon={faPaw} /></span>
          <span className="text-xl font-extrabold tracking-tight">PawFinds</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/radar" className="text-sm font-semibold text-muted-foreground hover:text-foreground">Volver al radar</Link>
        </div>
      </header>

      <section className="mx-auto mt-10 w-full max-w-md rounded-3xl border bg-card p-6 shadow-float sm:p-8">
        <h1 className="text-2xl font-extrabold">Tu comunidad te espera</h1>
        <p className="mt-1 text-sm text-muted-foreground">Accede para acompañar cada reencuentro.</p>
        <div className="mt-6 grid grid-cols-2 rounded-2xl bg-muted p-1">
          {(["login", "register"] as const).map((item) => (
            <button key={item} type="button" onClick={() => changeMode(item)}
              className={`rounded-xl px-3 py-2.5 text-sm font-bold ${mode === item ? "bg-card shadow-soft" : "text-muted-foreground"}`}>
              {item === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </button>
          ))}
        </div>

        <button type="button" disabled={busy} onClick={() => void finish(signInWithGoogleMock)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition hover:bg-muted disabled:opacity-60">
          <span aria-hidden className="text-base font-extrabold text-blue-600">G</span> Continuar con Google
        </button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />o continúa con tu correo<span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} noValidate className="space-y-4">
          {mode === "register" && <Field label="Nombre completo" value={name} onChange={setName} autoComplete="name" />}
          <Field label="Correo electrónico" value={email} onChange={setEmail} type="email" autoComplete="email" />
          <label className="block text-sm font-semibold">
            Contraseña
            <span className="relative mt-1.5 block">
              <input required value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"} className="w-full rounded-xl border bg-background px-3 py-3 pr-11 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
              <button type="button" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground"><Icon icon={showPassword ? faEyeSlash : faEye} /></button>
            </span>
          </label>
          {mode === "register" && <Field label="Confirmar contraseña" value={confirmPassword} onChange={setConfirmPassword} type="password" autoComplete="new-password" />}
          {mode === "login" && <button type="button" onClick={() => toast.info("La recuperación por correo estará disponible al conectar Firebase Auth.")} className="text-xs font-semibold text-primary hover:underline">¿Olvidaste tu contraseña?</button>}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
            {busy ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        </form>

        {mode === "login" && <p className="mt-4 rounded-xl bg-muted/70 p-3 text-xs text-muted-foreground">Cuenta demo: <strong>valentina@example.com</strong> · contraseña: <strong>pawfinds123</strong></p>}
        <p className="mt-4 text-center text-xs text-muted-foreground">Autenticación local de demostración, preparada para conectar Firebase Auth.</p>
      </section>
    </main>
  );
}

function Field({
  label, value, onChange, type = "text", autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input required value={value} onChange={(event) => onChange(event.target.value)} type={type} autoComplete={autoComplete}
        className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
    </label>
  );
}
