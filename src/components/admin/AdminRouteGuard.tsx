import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ADMIN_CHANGE_EVENT, applyOpsTheme, clearSimulation, getAdminPrefs, getAdminSession } from "@/services/adminService";

export const GuardScreen = ({ children }: { children?: ReactNode }) => (
  <div className="grid min-h-screen place-items-center bg-[var(--ops-bg,#090B10)] p-6 text-center text-sm text-[var(--ops-muted,#8E99AE)]">
    {children}
  </div>
);

/** Redirige a `/` sin avisos cuando el rol activo es PUBLIC_USER. */
export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    applyOpsTheme(getAdminPrefs().theme);
    const check = () => {
      const isStaff = getAdminSession().activeRole !== "PUBLIC_USER";
      setAllowed(isStaff);
      if (!isStaff) void navigate({ to: "/", replace: true });
    };
    check();
    window.addEventListener(ADMIN_CHANGE_EVENT, check);
    return () => {
      window.removeEventListener(ADMIN_CHANGE_EVENT, check);
      applyOpsTheme(null);
    };
  }, [navigate]);

  return allowed ? children : <GuardScreen />;
}

/** Ctrl + Shift + A abre la consola desde cualquier pantalla (solo desarrollo, sin Firebase Auth). */
export function AdminHotkey() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey || !event.shiftKey || event.code !== "KeyA") return;
      event.preventDefault();
      clearSimulation();
      void navigate({ to: "/admin" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
  return null;
}
