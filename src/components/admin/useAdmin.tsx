import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  ADMIN_CHANGE_EVENT, canView, getAdminPrefs, getAdminSession, getAdminSnapshot, saveAdminPrefs, applyOpsTheme,
} from "@/services/adminService";
import { ALERTS_CHANGE_EVENT } from "@/services/alertsService";
import { COMMUNITY_CHANGE_EVENT } from "@/services/communityService";
import { PETS_CHANGE_EVENT } from "@/services/petsService";
import type { AdminPrefs, AdminSession, AdminSnapshot, AdminViewId, Operator } from "@/types/admin";

export interface AdminSearch {
  view?: AdminViewId;
  filter?: string;
  case?: string;
  item?: string;
}

interface AdminContextValue {
  snapshot: AdminSnapshot;
  session: AdminSession;
  operator: Operator;
  prefs: AdminPrefs;
  setPrefs: (changes: Partial<AdminPrefs>) => void;
  view: AdminViewId;
  search: AdminSearch;
  can: (view: AdminViewId) => boolean;
  go: (view: AdminViewId, extra?: Omit<AdminSearch, "view">) => void;
  /** Ejecuta una acción del servicio y muestra el resultado. */
  run: (action: () => unknown, success: string) => Promise<boolean>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin necesita AdminProvider.");
  return context;
}

const EVENTS = [ADMIN_CHANGE_EVENT, ALERTS_CHANGE_EVENT, PETS_CHANGE_EVENT, COMMUNITY_CHANGE_EVENT, "storage"];

export function AdminProvider({ search, navigate, fallback, children }: {
  search: AdminSearch; navigate: (search: AdminSearch) => void; fallback: (error: string | null) => ReactNode; children: ReactNode;
}) {
  const [data, setData] = useState<{ snapshot: AdminSnapshot; session: AdminSession } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefsState] = useState(getAdminPrefs);
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    try {
      const snapshot = await getAdminSnapshot(prefs.period, prefs.territory);
      if (id !== request.current) return;
      setData({ snapshot, session: getAdminSession() });
      setError(null);
    } catch (reason) {
      console.error(reason);
      if (id === request.current) setError(reason instanceof Error ? reason.message : "No se pudo cargar la consola.");
    }
  }, [prefs.period, prefs.territory]);

  useEffect(() => {
    void load();
    const reload = () => void load();
    EVENTS.forEach((name) => window.addEventListener(name, reload));
    const timer = window.setInterval(reload, 60_000);
    return () => {
      EVENTS.forEach((name) => window.removeEventListener(name, reload));
      window.clearInterval(timer);
    };
  }, [load]);

  const setPrefs = (changes: Partial<AdminPrefs>) => {
    const next = saveAdminPrefs(changes);
    applyOpsTheme(next.theme);
    setPrefsState(next);
  };

  const operator = data?.snapshot.operators.find((item) => item.id === data.session.operatorId);
  if (!data || !operator) return fallback(error);

  const can = (view: AdminViewId) => canView(data.session.activeRole, view);
  const view = search.view && can(search.view) ? search.view : "overview";

  const run = async (action: () => unknown, success: string) => {
    try {
      await action();
      toast.success(success);
      return true;
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "No se pudo completar la acción.");
      return false;
    }
  };

  return (
    <AdminContext.Provider
      value={{ ...data, operator, prefs, setPrefs, view, search, can, run, go: (next, extra) => navigate({ view: next, ...extra }) }}
    >
      {children}
    </AdminContext.Provider>
  );
}
