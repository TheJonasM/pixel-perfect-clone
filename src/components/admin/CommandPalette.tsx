import { Search } from "lucide-react";
import { useState } from "react";
import { ADMIN_ROLES, ROLE_LABELS, setSimulatedRole } from "@/services/adminService";
import { useAdmin } from "./useAdmin";
import { Empty, Modal, cx, inputClass } from "./ui";
import { NAV_BLOCKS } from "./navigation";

interface Command {
  id: string;
  group: string;
  label: string;
  run: () => void;
}

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { snapshot, session, can, go } = useAdmin();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands: Command[] = [
    ...NAV_BLOCKS.flatMap((block) => block.items).filter((item) => can(item.id))
      .map((item) => ({ id: item.id, group: "Vista", label: item.label, run: () => go(item.id) })),
    ...(can("cases") ? snapshot.cases.map((item) => ({ id: item.id, group: "Caso", label: `${item.caseId} · ${item.title}`, run: () => go("cases", { case: item.caseId }) })) : []),
    ...(can("support") ? snapshot.tickets.map((item) => ({ id: item.code, group: "Ticket", label: `${item.code} · ${item.subject}`, run: () => go("support", { item: item.code }) })) : []),
    ...(can("moderation") ? snapshot.moderation.map((item) => ({ id: item.id, group: "Reporte", label: `${item.authorName} · ${item.excerpt.slice(0, 60)}`, run: () => go("moderation", { item: item.id }) })) : []),
    ...(session.realRole === "SUPER_ADMIN"
      ? ADMIN_ROLES.map((role) => ({ id: role, group: "Rol", label: `Ver consola como ${ROLE_LABELS[role]}`, run: () => setSimulatedRole(role) }))
      : []),
  ];
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const results = commands.filter((command) => {
    const haystack = normalize(`${command.group} ${command.label}`);
    return terms.every((term) => haystack.includes(term));
  }).slice(0, 12);

  const choose = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };

  return (
    <Modal title="Command Palette" onClose={onClose}>
      <label className="relative block">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-ops-muted" />
        <input
          autoFocus
          value={query}
          aria-label="Buscar vistas, casos, tickets, reportes o roles"
          placeholder="Vista, CASE-XXXX, ticket, reporte o rol…"
          className={cx(inputClass, "pl-9")}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setActive(Math.min(active + 1, results.length - 1)); }
            if (event.key === "ArrowUp") { event.preventDefault(); setActive(Math.max(active - 1, 0)); }
            if (event.key === "Enter") choose(results[active]);
          }}
        />
      </label>
      {results.length ? (
        <ul className="max-h-[50vh] overflow-y-auto">
          {results.map((command, index) => (
            <li key={`${command.group}-${command.id}`}>
              <button
                type="button"
                onClick={() => choose(command)}
                onPointerMove={() => setActive(index)}
                ref={(node) => { if (index === active) node?.scrollIntoView({ block: "nearest" }); }}
                className={cx("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm", index === active && "bg-ops-raised")}
              >
                <span className="w-14 shrink-0 text-[10px] font-bold uppercase tracking-wider text-ops-muted">{command.group}</span>
                <span className="truncate">{command.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <Empty>Sin resultados.</Empty>}
    </Modal>
  );
}
