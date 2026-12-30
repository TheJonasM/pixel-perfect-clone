import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Switch } from "@/components/ui/switch";
import { useSession } from "@/hooks/use-session";
import { updateUserProfile } from "@/services/authService";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Editar perfil — PawFinds" }] }),
  component: EditProfilePage,
});

function EditProfilePage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [communityRole, setCommunityRole] = useState<"Tutor" | "Voluntario" | "Rescatista" | "Veterinaria / Refugio">("Tutor");
  const [bio, setBio] = useState("");
  const [phonePrivate, setPhonePrivate] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setPhotoURL(user.photoURL);
      setPhone(user.phone ?? "");
      setCity(user.city ?? "");
      setCountry(user.country ?? "");
      setCommunityRole(user.communityRole ?? "Tutor");
      setBio(user.bio ?? "");
      setPhonePrivate(user.phonePrivate ?? true);
      setVerified(user.verified ?? false);
    }
  }, [user]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      updateUserProfile({ displayName, photoURL, phone, city, country, communityRole, bio, phonePrivate, verified });
      toast.success("Perfil actualizado.");
      void navigate({ to: "/profile" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar el perfil.");
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) {
      setError("Elige una imagen menor a 2.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoURL(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => setError("No pudimos leer la foto seleccionada.");
    reader.readAsDataURL(file);
  };

  const completeness = [
    Boolean(user?.email),
    Boolean(displayName),
    Boolean(photoURL),
    Boolean(phone),
  ].filter(Boolean).length * 25;

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Editar perfil</h1>
        {!ready ? (
          <div className="mt-6 h-48 animate-pulse rounded-3xl bg-muted" />
        ) : !user ? (
          <section className="mt-6 rounded-3xl border bg-card p-6">
            <p className="text-muted-foreground">Inicia sesión para editar tu perfil.</p>
            <Link to="/login" className="mt-4 inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Iniciar sesión</Link>
          </section>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-5 rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
            <label className="block text-sm font-semibold">
              Nombre completo
              <input required value={displayName} onChange={(event) => setDisplayName(event.target.value)}
                className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none focus:ring-2 focus:ring-primary/40" />
            </label>
            <label className="block text-sm font-semibold">
              Correo electrónico
              <input readOnly value={user.email} className="mt-1.5 w-full cursor-not-allowed rounded-xl border bg-muted px-3 py-3 text-muted-foreground" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Teléfono / WhatsApp
                <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+57 300 000 0000"
                  className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none" />
              </label>
              <label className="block text-sm font-semibold">Ciudad
                <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Bogotá"
                  className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none" />
              </label>
              <label className="block text-sm font-semibold">País
                <input value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Colombia"
                  className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none" />
              </label>
              <label className="block text-sm font-semibold">Rol en la comunidad
                <select value={communityRole} onChange={(event) => setCommunityRole(event.target.value as typeof communityRole)}
                  className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none">
                  {(["Tutor", "Voluntario", "Rescatista", "Veterinaria / Refugio"] as const).map((role) => <option key={role}>{role}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm font-semibold">Biografía corta
              <textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} maxLength={240}
                className="mt-1.5 w-full resize-none rounded-xl border bg-background px-3 py-3 outline-none" />
            </label>
            <div className="flex items-center justify-between gap-4 rounded-2xl border p-3 text-sm">
              <label htmlFor="phone-private-toggle" className="font-medium">Mostrar mi teléfono solo al coordinar un rescate</label>
              <Switch
                id="phone-private-toggle"
                checked={phonePrivate}
                onCheckedChange={setPhonePrivate}
                aria-label="Mostrar mi teléfono solo al coordinar un rescate"
                className="h-6 w-11 data-[state=unchecked]:bg-muted"
                style={phonePrivate ? { background: "linear-gradient(110deg, #F43F5E, #8B5CF6)" } : undefined}
              />
            </div>
            <label className="block text-sm font-semibold">
              Foto de perfil (URL)
              <input value={photoURL} onChange={(event) => setPhotoURL(event.target.value)} placeholder="https://…"
                className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none focus:ring-2 focus:ring-primary/40" />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-bold hover:bg-muted">
                Subir foto
                <input type="file" accept="image/*" onChange={onFile} className="hidden" />
              </label>
              {photoURL && <button type="button" onClick={() => setPhotoURL("")} className="text-sm font-bold text-destructive">Quitar foto</button>}
            </div>
            {photoURL && <img src={photoURL} alt="Vista previa del perfil" className="h-24 w-24 rounded-full object-cover" />}
            <section className="rounded-2xl bg-muted/60 p-4">
              <div className="flex items-center justify-between text-sm">
                <strong>Completitud del perfil</strong><span>{completeness}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-brand" style={{ width: `${completeness}%` }} /></div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <span>✓ Correo confirmado</span><span>{photoURL ? "✓" : "○"} Foto de perfil</span>
                <span>{phone ? "✓" : "○"} Teléfono de contacto</span><span>{verified ? "✓" : "○"} Verificación de identidad</span>
              </div>
              <button type="button" onClick={() => setVerified(true)} className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
                {verified ? "Verificado" : "Verificar mi cuenta"}
              </button>
            </section>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>}
            <div className="flex gap-3">
              <button type="submit" className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Guardar cambios</button>
              <Link to="/profile" className="rounded-xl border px-4 py-3 text-sm font-bold">Cancelar</Link>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
