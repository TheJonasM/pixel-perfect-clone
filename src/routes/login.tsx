import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { faEnvelope, faEye, faEyeSlash, faLock, faPaw, faShieldHalved, faUser } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/AppShell";
import { signInWithEmailMock, signInWithGoogleMock, signUpWithEmailMock } from "@/services/authService";
import type { UserProfile } from "@/types/user";
import pet1 from "@/assets/pet-1.jpg";
import pet4 from "@/assets/pet-4.jpg";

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
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => setDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const passwordCriteria = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const passwordStrength = password.length === 0
    ? null
    : password.length >= 12 && passwordCriteria >= 3
      ? "Fuerte"
      : password.length >= 8 && passwordCriteria >= 2
        ? "Media"
        : "Débil";
  const strengthLevel = passwordStrength === "Fuerte" ? 3 : passwordStrength === "Media" ? 2 : 1;
  const strengthColor = passwordStrength === "Fuerte" ? "bg-emerald-500" : passwordStrength === "Media" ? "bg-amber-500" : "bg-rose-500";
  const strengthText = passwordStrength === "Fuerte" ? "text-emerald-600 dark:text-emerald-400" : passwordStrength === "Media" ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400";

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
    <main className="relative isolate min-h-screen overflow-hidden bg-hero px-4 py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {Array.from({ length: 14 }).map((_, index) => {
          const trackIndex = index % 7;
          const rightTrack = index >= 7;
          return (
            <Icon
              key={index}
              icon={faPaw}
              className="paw-footprint animate-paw-step absolute text-[#F43F5E]/[0.22] dark:text-[#8B5CF6]/[0.18]"
              style={{
                left: rightTrack ? undefined : `${4 + trackIndex * 2.4 + (trackIndex % 2 ? 1.4 : 0)}%`,
                right: rightTrack ? `${4 + trackIndex * 2.4 + (trackIndex % 2 ? 1.4 : 0)}%` : undefined,
                top: `${18 + trackIndex * 10}%`,
                rotate: trackIndex % 2 ? "12deg" : "-12deg",
                fontSize: "36px",
                animationDelay: `${trackIndex * 0.38}s`,
              }}
            />
          );
        })}
      </div>
      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-primary-foreground shadow-soft dark:text-navy"><Icon icon={faPaw} /></span>
          <span className="text-xl font-extrabold tracking-tight">PawFinds</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">← Volver al inicio</Link>
        </div>
      </header>

      <div className="relative z-10 mx-auto mt-8 grid max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-float lg:grid-cols-[1fr_440px]">
        <section className="relative hidden h-full min-h-[720px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#ffe6ef] via-[#f4e8ff] to-[#e7e5ff] p-8 text-slate-900 dark:bg-[#0e1428] dark:bg-none dark:text-white lg:flex">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[#F43F5E]/25 blur-[90px]" />
            <div className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-[#8B5CF6]/30 blur-[100px]" />
          </div>
          {Array.from({ length: 12 }).map((_, index) => (
            <Icon key={index} icon={faPaw} className="paw-footprint animate-paw-step pointer-events-none absolute text-coral/15 dark:text-white/5"
              style={{ left: `${12 + (index % 4) * 18}%`, top: `${8 + index * 7}%`, rotate: index % 2 ? "10deg" : "-10deg", animationDelay: `${index * 0.28}s` }} />
          ))}
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-soft backdrop-blur-md dark:border-white/15 dark:bg-white/5 dark:text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F43F5E]" />
              Red global de rescate animal
            </span>
            <h2 className="mt-6 max-w-sm text-4xl font-extrabold leading-tight">Cada huella tiene una historia.</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-white/65">Un lugar para encontrar ayuda y acercar cada mascota a casa.</p>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-sm">
            <div aria-hidden="true" className="pointer-events-none absolute inset-[-2rem] z-0 grid place-items-center">
              <span className="absolute h-[25rem] w-[25rem] rounded-full border border-coral/15 motion-safe:animate-pulse dark:border-coral/20" />
              <span className="absolute h-[20rem] w-[20rem] rounded-full border border-violet/15 motion-safe:animate-pulse dark:border-violet/20" style={{ animationDelay: "450ms" }} />
              <span className="absolute h-[15rem] w-[15rem] rounded-full border border-coral/10 motion-safe:animate-pulse dark:border-coral/15" style={{ animationDelay: "900ms" }} />
            </div>
            <div className="relative z-10 aspect-[4/3] overflow-hidden rounded-3xl border border-white/80 ring-4 ring-white/85 shadow-xl dark:border-white/10 dark:ring-white/10 dark:shadow-[0_24px_70px_rgba(0,0,0,0.4)]">
              <img
                src={pet1}
                alt=""
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out ${dark ? "scale-105 opacity-0" : "scale-100 opacity-100"}`}
              />
              <img
                src={pet4}
                alt=""
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out ${dark ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/55 to-transparent dark:from-slate-950/75" />
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-800 shadow-soft backdrop-blur-md dark:border-white/20 dark:bg-white/15 dark:text-white">
                <span className="text-emerald-600 dark:text-emerald-300">●</span>
                {dark ? "Comunidad activa 24/7 · Radar nocturno" : "Reencuentro verificado · Radar activo"}
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/75 p-3 text-slate-900 shadow-soft backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] dark:text-white">
            <span className="h-11 w-11 shrink-0 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] p-[1.5px]">
              <span className="block h-full w-full overflow-hidden rounded-full bg-slate-950">
                <video autoPlay loop muted playsInline poster="/RASTRO1.jpeg" src="/RASTRO1.mp4" className="h-full w-full scale-[1.45] object-cover" />
              </span>
            </span>
            <p className="text-sm font-semibold text-slate-800 dark:text-white/90">Rastro te acompaña · Reportes, mapa y soporte</p>
          </div>
        </section>
        <section className="relative z-10 bg-white p-6 dark:bg-slate-900 sm:p-8">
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
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
              <path fill="#4285F4" d="M21.35 12.21c0-.71-.06-1.24-.19-1.78H12v3.41h5.37c-.11.8-.69 2-1.99 2.81l-.02.11 2.89 2.24.2.02c1.83-1.69 2.9-4.18 2.9-6.81Z" />
              <path fill="#34A853" d="M12 21.2c2.63 0 4.83-.86 6.44-2.35l-3.07-2.38c-.82.57-1.92.97-3.37.97-2.57 0-4.75-1.69-5.53-4.02l-.11.01-3 2.32-.04.11A9.2 9.2 0 0 0 12 21.2Z" />
              <path fill="#FBBC05" d="M6.47 13.42A5.67 5.67 0 0 1 6.16 12c0-.49.09-.96.31-1.42v-.12L3.42 8.1l-.1.05A9.2 9.2 0 0 0 2.8 12c0 1.38.35 2.68.91 3.85l2.76-2.43Z" />
              <path fill="#EA4335" d="M12 6.58c1.83 0 3.06.79 3.77 1.45l2.75-2.68C16.83 3.9 14.63 3 12 3a9.2 9.2 0 0 0-8.29 5.15l2.76 2.43C7.25 8.27 9.43 6.58 12 6.58Z" />
            </svg>
            Continuar con Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span className="relative z-10 whitespace-nowrap bg-white px-3 dark:bg-slate-900">o continúa con tu correo</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <form onSubmit={submit} noValidate className="space-y-4">
            {mode === "register" && <Field label="Nombre completo" value={name} onChange={setName} autoComplete="name" placeholder="Tu nombre completo" icon={faUser} />}
            <Field label="Correo electrónico" value={email} onChange={setEmail} type="email" autoComplete="email" placeholder="tu@correo.com" icon={faEnvelope} />
            <div className="block text-sm font-semibold">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="login-password">Contraseña</label>
                {mode === "login" && <button type="button" onClick={() => toast.info("La recuperación por correo estará disponible al conectar Firebase Auth.")} className="text-xs font-semibold text-slate-500 hover:text-violet-600 hover:underline underline-offset-4 dark:text-slate-400 dark:hover:text-violet-400">¿Olvidaste tu contraseña?</button>}
              </div>
              <span className="relative mt-1.5 block rounded-xl border bg-background transition focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/30">
                <Icon icon={faLock} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input id="login-password" required value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"}
                  placeholder="••••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} className="w-full rounded-xl border-0 bg-transparent py-3 pl-10 pr-11 text-sm outline-none focus:ring-0" />
                <button type="button" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground"><Icon icon={showPassword ? faEyeSlash : faEye} /></button>
              </span>
              {mode === "register" && passwordStrength && (
                <div className="mt-2" aria-live="polite">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-muted-foreground">Seguridad de contraseña</span>
                    <span className={`font-semibold ${strengthText}`}>{passwordStrength}</span>
                  </div>
                  <div className="mt-1.5 flex gap-1" aria-label={`Seguridad ${passwordStrength.toLowerCase()}`}>
                    {[1, 2, 3].map((level) => (
                      <span key={level} className={`h-1 flex-1 rounded-full ${level <= strengthLevel ? strengthColor : "bg-slate-200 dark:bg-slate-800"}`} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            {mode === "register" && <Field label="Confirmar contraseña" value={confirmPassword} onChange={setConfirmPassword} type="password" autoComplete="new-password" placeholder="••••••••" icon={faLock} />}
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
              {busy ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </button>
          </form>

          {mode === "login" && (
            <button type="button" onClick={() => { setEmail("valentina@example.com"); setPassword("pawfinds123"); setError(""); }}
              className="mt-4 block w-full text-center text-xs text-slate-500 hover:text-violet-600 hover:underline underline-offset-4 dark:text-slate-400 dark:hover:text-violet-400">Autocompletar cuenta demo</button>
          )}
          <div className="mt-5 flex items-start gap-2 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            <Icon icon={faShieldHalved} className="mt-0.5 shrink-0 text-violet-500" />
            <p>Tu contacto solo se comparte cuando decides coordinar un rescate.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Field({
  label, value, onChange, type = "text", autoComplete, placeholder, icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  placeholder: string;
  icon: IconDefinition;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <span className="relative mt-1.5 block rounded-xl border bg-background transition focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/30">
        <Icon icon={icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input required value={value} onChange={(event) => onChange(event.target.value)} type={type} autoComplete={autoComplete} placeholder={placeholder}
          className="w-full rounded-xl border-0 bg-transparent py-3 pl-10 pr-3 text-sm outline-none focus:ring-0" />
      </span>
    </label>
  );
}
