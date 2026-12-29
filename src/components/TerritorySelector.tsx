import { useMemo, useState } from "react";
import { faLocationDot, faCrosshairs, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import { useTerritory } from "@/contexts/TerritoryContext";
import type { Territory } from "@/data/mockTerritories";

function territoryLabel(territory: Territory) {
  if (territory.id === "world") return territory.name;
  return territory.country ? `${territory.name}, ${territory.country}` : territory.name;
}

function TerritoryOptions({
  search,
  onChoose,
  selectedId,
}: {
  search: string;
  onChoose: (id: string) => void;
  selectedId: string;
}) {
  const territories = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es-CO");
    return MOCK_TERRITORIES.filter((item) => `${item.name} ${item.country}`.toLocaleLowerCase("es-CO").includes(term));
  }, [search]);

  if (territories.length === 0) {
    return <p className="p-3 text-center text-sm text-muted-foreground">No encontramos esa ubicación.</p>;
  }

  return (
    <div className="max-h-64 space-y-1 overflow-y-auto">
      {territories.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChoose(item.id)}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${selectedId === item.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
        >
          <span>{territoryLabel(item)}</span>
          {selectedId === item.id && <span aria-label="Seleccionado">✓</span>}
        </button>
      ))}
    </div>
  );
}

export function TerritorySelector() {
  const { territory, chooseTerritory, requestLocation } = useTerritory();
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectTerritory = (id: string) => {
    chooseTerritory(id);
    setDesktopOpen(false);
    setMobileOpen(false);
    setSearch("");
  };

  return (
    <>
      <div className="relative hidden shrink-0 md:block">
        <button
          type="button"
          aria-expanded={desktopOpen}
          aria-label={`Ubicación seleccionada: ${territory.name}`}
          onClick={() => setDesktopOpen((value) => !value)}
          className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm font-semibold"
        >
          <Icon icon={faLocationDot} className="text-coral" />
          <span className="max-w-36 truncate">{territory.name}</span>
        </button>
        {desktopOpen && (
          <div className="absolute right-0 top-full z-[1100] mt-2 w-72 rounded-2xl border bg-card p-2 shadow-float">
            <label className="mb-2 flex items-center gap-2 rounded-xl bg-muted px-3 py-2">
              <Icon icon={faMagnifyingGlass} className="text-muted-foreground" />
              <input
                autoFocus
                aria-label="Buscar ubicación"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar ciudad o país"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </label>
            <TerritoryOptions search={search} selectedId={territory.id} onChoose={selectTerritory} />
            <button type="button" onClick={() => { setDesktopOpen(false); requestLocation(); }} className="mt-2 flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-bold">
              <Icon icon={faCrosshairs} className="text-coral" /> Mi ubicación
            </button>
          </div>
        )}
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-muted md:hidden" aria-label={`Ubicación: ${territory.name}`}>
            <Icon icon={faLocationDot} className="text-coral" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-3xl p-5">
          <SheetTitle className="text-left">Elige una ubicación</SheetTitle>
          <p className="mt-1 text-sm text-muted-foreground">Explora alertas en cualquier lugar.</p>
          <label className="mt-4 flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5">
            <Icon icon={faMagnifyingGlass} className="text-muted-foreground" />
            <input
              aria-label="Buscar ubicación"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar ciudad o país"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="mt-2">
            <TerritoryOptions search={search} selectedId={territory.id} onChoose={selectTerritory} />
          </div>
          <SheetClose asChild>
            <button type="button" onClick={() => requestLocation()} className="mt-3 flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold">
              <Icon icon={faCrosshairs} className="text-coral" /> Mi ubicación
            </button>
          </SheetClose>
        </SheetContent>
      </Sheet>
    </>
  );
}
