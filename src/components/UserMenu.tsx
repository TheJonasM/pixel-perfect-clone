import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, LogOut, PawPrint, Pencil, User } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { initials, useSession } from "@/hooks/use-session";
import { setCommunityPrefs, useCommunityPrefs } from "@/lib/communityPrefs";
import { setDarkTheme, useDarkTheme } from "@/lib/theme";
import { signOut } from "@/services/authService";

const itemClass = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition hover:bg-muted";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-muted">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export function UserMenu() {
  const { user } = useSession();
  const navigate = useNavigate();
  const prefs = useCommunityPrefs();
  const dark = useDarkTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) {
    return (
      <Link to="/login" className="ml-1 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-muted">
        Acceso
      </Link>
    );
  }

  const online = prefs.showOnlineStatus && !prefs.discreetMode;
  const avatar = (
    <span className="relative inline-flex h-full w-full items-center justify-center p-0 leading-none">
      {user.photoURL ? <img src={user.photoURL} alt="" className="absolute inset-0 h-full w-full rounded-full object-cover" /> : initials(user.displayName)}
    </span>
  );
  const logout = async () => {
    close();
    try {
      await signOut();
      toast.success("Sesión cerrada");
      await navigate({ to: "/" });
    } catch (error) {
      console.error("No se pudo cerrar la sesión.", error);
      toast.error("No se pudo cerrar la sesión.");
    }
  };

  return (
    <div ref={ref} className="relative ml-1">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Abrir menú de tu cuenta"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand p-0 text-sm font-bold leading-none text-primary-foreground dark:text-navy"
      >
        {avatar}
        {user.verified ? (
          <span aria-label="Verificado" className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-card bg-violet text-[8px] text-white">✓</span>
        ) : null}
        {online ? <span aria-label="En línea" className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" /> : null}
      </button>

      {open ? (
        <div className="pf-rise pf-thin-scroll absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-5rem)] w-72 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-2 text-foreground shadow-xl dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center gap-3 p-2">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-primary-foreground dark:text-navy">{avatar}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.displayName}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          </div>
          <Link to="/community/profile/$userId" params={{ userId: "me" }} onClick={close} className={itemClass}><User className="h-4 w-4 text-violet-500" /> Ver mi perfil</Link>
          <Link to="/profile/edit" onClick={close} className={itemClass}><Pencil className="h-4 w-4 text-violet-500" /> Editar perfil</Link>

          <div className="my-1 border-t border-slate-200/70 pt-1 dark:border-white/10">
            <Toggle label="Modo discreto" checked={prefs.discreetMode} onChange={(discreetMode) => setCommunityPrefs({ discreetMode })} />
            <Toggle label="Estado en línea" checked={prefs.showOnlineStatus} onChange={(showOnlineStatus) => setCommunityPrefs({ showOnlineStatus })} />
            <Toggle label="Sonidos de reacciones" checked={prefs.reactionSounds} onChange={(reactionSounds) => setCommunityPrefs({ reactionSounds })} />
            <Toggle label="Autoplay de videos" checked={prefs.videoAutoplay} onChange={(videoAutoplay) => setCommunityPrefs({ videoAutoplay })} />
            <Toggle label="Tema oscuro" checked={dark} onChange={setDarkTheme} />
          </div>

          <div className="border-t border-slate-200/70 pt-1 dark:border-white/10">
            <Link to="/pets" onClick={close} className={itemClass}><PawPrint className="h-4 w-4 text-violet-500" /> Mis mascotas</Link>
            <Link to="/community" search={{ tab: "saved" }} onClick={close} className={itemClass}><Bookmark className="h-4 w-4 text-violet-500" /> Guardados</Link>
            <button type="button" onClick={() => void logout()} className={`${itemClass} text-rose-600 dark:text-rose-300`}><LogOut className="h-4 w-4" /> Cerrar sesión</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
