import { useEffect, useState, type FormEvent } from "react";
import { Download, ExternalLink, Eye, EyeOff, IdCard, QrCode, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { downloadPetQrCard, generatePetQrDataUrl } from "@/lib/qrGenerator";
import { updatePet } from "@/services/petsService";
import type { PetProfile } from "@/types/pets";
import { Card, FormField, inputClass, persist, PillGroup, primaryButtonClass, secondaryButtonClass } from "./ui";

export function IdentityTab({ pet }: { pet: PetProfile }) {
  const [form, setForm] = useState({
    name: pet.name,
    species: pet.species,
    size: pet.size,
    sex: pet.sex,
    breed: pet.breed,
    ageLabel: pet.ageLabel,
    colorAndMarks: pet.colorAndMarks,
  });
  const [secret, setSecret] = useState(pet.secretVerificationMark);
  const [showSecret, setShowSecret] = useState(false);
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState("");

  useEffect(() => {
    let active = true;
    void generatePetQrDataUrl(pet.pawfindsId).then((url) => {
      if (active) setQr(url);
    }).catch((error: unknown) => {
      console.error("No se pudo generar el código QR.", error);
      if (active) setQrError("No se pudo generar el QR.");
    });
    return () => { active = false; };
  }, [pet.pawfindsId]);

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void persist(() => updatePet(pet.id, { ...form, name: form.name.trim() }), "Identidad actualizada.");
  };

  const download = () => {
    void downloadPetQrCard(pet).catch((error: unknown) => {
      console.error("No se pudo descargar la tarjeta QR.", error);
      toast.error("No se pudo descargar el QR.");
    });
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-5">
        <Card title="Datos de identidad" icon={<IdCard className="h-5 w-5" />}>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Nombre" htmlFor="edit-name">
                <input id="edit-name" required pattern=".*\S.*" maxLength={60} value={form.name} onChange={(event) => update("name", event.target.value)} className={inputClass} />
              </FormField>
              <PillGroup label="Especie" value={form.species} onChange={(value) => update("species", value)} choices={[
                { value: "perro", label: "Perro" }, { value: "gato", label: "Gato" }, { value: "otro", label: "Otro" },
              ]} />
              <FormField label="Raza" htmlFor="edit-breed">
                <input id="edit-breed" value={form.breed} onChange={(event) => update("breed", event.target.value)} className={inputClass} />
              </FormField>
              <FormField label="Edad aproximada" htmlFor="edit-age">
                <input id="edit-age" value={form.ageLabel} onChange={(event) => update("ageLabel", event.target.value)} className={inputClass} />
              </FormField>
              <PillGroup label="Tamaño" value={form.size} onChange={(value) => update("size", value)} choices={[
                { value: "pequeno", label: "Pequeño" }, { value: "mediano", label: "Mediano" }, { value: "grande", label: "Grande" },
              ]} />
              <PillGroup label="Sexo" value={form.sex} onChange={(value) => update("sex", value)} choices={[
                { value: "macho", label: "Macho" }, { value: "hembra", label: "Hembra" }, { value: "desconocido", label: "No sé" },
              ]} />
            </div>
            <FormField label="Señas particulares" htmlFor="edit-marks">
              <textarea id="edit-marks" rows={2} value={form.colorAndMarks} onChange={(event) => update("colorAndMarks", event.target.value)} className={`${inputClass} resize-none`} />
            </FormField>
            <div className="flex justify-end"><button type="submit" className={primaryButtonClass}>Guardar identidad</button></div>
          </form>
        </Card>

        <Card title="Seña Secreta Anti-Estafa" description="Privada: nunca aparece en el QR público." icon={<ShieldCheck className="h-5 w-5" />}>
          {showSecret ? (
            <textarea aria-label="Seña secreta" rows={3} value={secret} onChange={(event) => setSecret(event.target.value)} className={`${inputClass} resize-none`} />
          ) : (
            <p className={`${inputClass} tracking-[0.3em]`} aria-label="Seña secreta oculta">••••••</p>
          )}
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setShowSecret((value) => !value)} className={secondaryButtonClass}>
              {showSecret ? <><EyeOff className="h-4 w-4" /> Ocultar</> : <><Eye className="h-4 w-4" /> Mostrar</>}
            </button>
            {showSecret ? (
              <button type="button" onClick={() => void persist(() => updatePet(pet.id, { secretVerificationMark: secret }), "Seña secreta guardada.")} className={primaryButtonClass}>Guardar seña</button>
            ) : null}
          </div>
        </Card>
      </div>

      <Card title="QR de identidad" description={pet.pawfindsId} icon={<QrCode className="h-5 w-5" />}>
        {qrError ? <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{qrError}</p> : (
          <div className="relative mx-auto h-56 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 dark:border-white/10">
            {qr ? <img src={qr} alt={`Código QR de ${pet.name}`} className={`h-full w-full rounded-xl ${pet.qrPublicEnabled ? "" : "opacity-20"}`} /> : null}
            {pet.qrPublicEnabled
              ? <span aria-hidden="true" className="qr-scan-beam pointer-events-none absolute inset-x-2 top-2 h-[2px] bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6] opacity-70" />
              : <span className="absolute inset-0 grid place-items-center text-sm font-bold text-slate-700">QR desactivado</span>}
          </div>
        )}
        <div className="mt-4 space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
            QR público activo
            <Switch checked={pet.qrPublicEnabled} onCheckedChange={(value) => void persist(() => updatePet(pet.id, { qrPublicEnabled: value }))} />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
            Modo Emergencia en QR
            <Switch checked={pet.qrEmergencyMode} onCheckedChange={(value) => void persist(() => updatePet(pet.id, { qrEmergencyMode: value }))} />
          </label>
          <button type="button" disabled={!qr} onClick={download} className={`${primaryButtonClass} w-full`}><Download className="h-4 w-4" /> Descargar QR (PNG)</button>
          <a href={`/pet/${pet.pawfindsId}`} target="_blank" rel="noreferrer" className={`${secondaryButtonClass} w-full`}><ExternalLink className="h-4 w-4" /> Abrir vista pública</a>
        </div>
      </Card>
    </div>
  );
}
