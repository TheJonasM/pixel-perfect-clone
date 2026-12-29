import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useSession } from "@/hooks/use-session";
import { updateUserProfile } from "@/services/authService";
import demoPhoto from "@/assets/pet-1.jpg";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Editar perfil — PawFinds" }] }),
  component: EditProfilePage,
});

function EditProfilePage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setPhotoURL(user.photoURL);
    }
  }, [user]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      updateUserProfile({ displayName, photoURL });
      toast.success("Perfil actualizado.");
      void navigate({ to: "/profile" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar el perfil.");
    }
  };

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
            <label className="block text-sm font-semibold">
              Foto de perfil (URL)
              <input value={photoURL} onChange={(event) => setPhotoURL(event.target.value)} placeholder="https://…"
                className="mt-1.5 w-full rounded-xl border bg-background px-3 py-3 outline-none focus:ring-2 focus:ring-primary/40" />
            </label>
            <button type="button" onClick={() => setPhotoURL(demoPhoto)} className="text-sm font-bold text-primary hover:underline">Usar imagen local de demostración</button>
            {photoURL && <img src={photoURL} alt="Vista previa del perfil" className="h-24 w-24 rounded-full object-cover" />}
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
