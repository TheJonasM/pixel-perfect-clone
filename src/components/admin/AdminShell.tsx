import { Link } from "@tanstack/react-router";
import { ArrowLeft, Command as CommandIcon, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ADMIN_ROLES, ROLE_LABELS, clearSimulation, setSimulatedRole } from "@/services/adminService";
import type { PeriodId, TerritoryScope } from "@/types/admin";
import { CommandPalette } from "./CommandPalette";
import { NAV_BLOCKS } from "./navigation";
import { useAdmin } from "./useAdmin";
import { Button, Select, cx, formatDate } from "./ui";

const PERIODS: { value: PeriodId; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
  { value: "quarter", label: "Trimestre" },
];

const TERRITORIES: { value: TerritoryScope; label: string }[] = [
  { value: "global", label: "Global" },
  { value: "la-ceja", label: "La Ceja" },
  { value: "oriente", label: "Oriente" },
  { value: "medellin", label: "Medellín" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { snapshot, session, operator, prefs, setPrefs, view, can, go } = useAdmin();
  const [palette, setPalette] = useState(false);
  const collapsed = prefs.sidebarCollapsed;
  const blocks = NAV_BLOCKS.map((block) => ({ ...block, items: block.items.filter((item) => can(item.id)) })).filter((block) => block.items.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.code === "KeyK") {
        event.preventDefault();
        setPalette((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="ops-root flex h-dvh overflow-hidden bg-ops-bg text-sm">
      <aside className={cx("flex shrink-0 flex-col border-r border-ops-line bg-ops-card transition-[width]", collapsed ? "w-16" : "w-16 md:w-60")}>
        <div className="flex h-14 items-center gap-2 border-b border-ops-line px-3">
          {collapsed ? null : (
            <div className="hidden min-w-0 flex-1 md:block">
              <p className="truncate font-bold tracking-tight">PawFinds Core</p>
              <p className="text-[10px] font-bold tracking-[0.18em] text-ops-accent">OPS · SOC</p>
            </div>
          )}
          <button
            type="button"
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
            aria-expanded={!collapsed}
            onClick={() => setPrefs({ sidebarCollapsed: !collapsed })}
            className="mx-auto hidden rounded-md p-2 text-ops-muted hover:bg-ops-raised md:block"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <span className="mx-auto font-bold text-ops-accent md:hidden">PF</span>
        </div>
        <nav aria-label="Consola" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
          {blocks.map((block) => (
            <div key={block.title} className="space-y-0.5">
              {collapsed ? <hr className="border-ops-line" /> : <p className="hidden px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ops-muted md:block">{block.title}</p>}
              {block.items.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  aria-current={view === id ? "page" : undefined}
                  onClick={() => go(id)}
                  className={cx(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium",
                    view === id ? "bg-ops-raised text-ops-accent" : "text-ops-muted hover:bg-ops-raised hover:text-ops-text",
                    collapsed ? "justify-center" : "justify-center md:justify-start",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {collapsed ? null : <span className="hidden truncate md:inline">{label}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <Link to="/" aria-label="Volver a la app pública" className="flex items-center justify-center gap-2 border-t border-ops-line px-3 py-3 text-xs text-ops-muted hover:text-ops-text">
          <ArrowLeft className="h-3.5 w-3.5" />
          {collapsed ? null : <span className="hidden md:inline">App pública</span>}
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b border-ops-line bg-ops-card px-4 py-2">
          <Select label="Periodo" value={prefs.period} options={PERIODS} onChange={(period) => setPrefs({ period })} className="w-32" />
          <Select label="Territorio" value={prefs.territory} options={TERRITORIES} onChange={(territory) => setPrefs({ territory })} className="w-32" />
          <Button onClick={() => setPalette(true)} aria-label="Abrir Command Palette"><CommandIcon className="h-3.5 w-3.5" />K</Button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-ops-muted">Datos al {formatDate(snapshot.generatedAt)}</span>
            {session.realRole === "SUPER_ADMIN" ? (
              <Select
                label="Ver consola como"
                value={session.activeRole}
                options={ADMIN_ROLES.map((role) => ({ value: role, label: `Ver como: ${ROLE_LABELS[role]}` }))}
                onChange={(role) => (role === session.realRole ? clearSimulation() : setSimulatedRole(role))}
                className="w-52"
              />
            ) : null}
            <Button aria-label={prefs.theme === "dark" ? "Usar tema claro" : "Usar tema oscuro"} onClick={() => setPrefs({ theme: prefs.theme === "dark" ? "light" : "dark" })}>
              {prefs.theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>
            <span className="hidden text-xs font-semibold lg:inline">{operator.name}</span>
          </div>
        </header>
        <main key={view} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
      {palette ? <CommandPalette onClose={() => setPalette(false)} /> : null}
    </div>
  );
}
