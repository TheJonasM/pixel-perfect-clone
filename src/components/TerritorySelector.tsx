import { useState } from "react";
import { faLocationDot, faCrosshairs } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";
import { Icon } from "@/components/Icon";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MOCK_TERRITORIES } from "@/data/mockTerritories";
import { useTerritory } from "@/contexts/TerritoryContext";

function useCurrentLocation() {
  const { useCoordinates } = useTerritory();
  return () => {
    if (!navigator.geolocation) {
      toast.error("Este navegador no permite consultar la ubicación. Puedes elegir un territorio.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        useCoordinates({ lat: coords.latitude, lng: coords.longitude });
        toast.success("El radar ahora usa tu ubicación actual.");
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "No se concedió permiso de ubicación. Elige un territorio para continuar."
          : "No pudimos obtener tu ubicación. Elige un territorio para continuar.";
        toast.error(message);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };
}

export function TerritorySelector() {
  const { territory, chooseTerritory } = useTerritory();
  const [open, setOpen] = useState(false);
  const locate = useCurrentLocation();

  return (
    <>
      <label className="hidden shrink-0 items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm font-semibold md:flex">
        <Icon icon={faLocationDot} className="text-coral" />
        <select
          aria-label="Seleccionar territorio"
          value={territory.id === "current-location" ? "" : territory.id}
          onChange={(event) => chooseTerritory(event.target.value)}
          className="max-w-32 cursor-pointer bg-transparent outline-none"
        >
          {territory.id === "current-location" && <option value="">Tu ubicación</option>}
          {MOCK_TERRITORIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button type="button" aria-label="Usar mi ubicación" onClick={locate} className="rounded-lg p-1.5 hover:bg-background">
          <Icon icon={faCrosshairs} />
        </button>
      </label>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-muted md:hidden" aria-label={`Territorio: ${territory.name}`}>
            <Icon icon={faLocationDot} className="text-coral" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-3xl p-5">
          <SheetTitle className="text-left">Elige tu territorio</SheetTitle>
          <p className="mt-1 text-sm text-muted-foreground">El Radar mostrará señales cercanas a esta zona.</p>
          <div className="mt-4 space-y-2">
            {MOCK_TERRITORIES.map((item) => (
              <SheetClose asChild key={item.id}>
                <button
                  type="button"
                  onClick={() => chooseTerritory(item.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold ${territory.id === item.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  <span>{item.name}, {item.department}</span>
                  {territory.id === item.id && <span aria-label="Seleccionado">✓</span>}
                </button>
              </SheetClose>
            ))}
            <button type="button" onClick={() => { setOpen(false); locate(); }} className="flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold">
              <Icon icon={faCrosshairs} className="text-coral" /> Usar mi ubicación
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
