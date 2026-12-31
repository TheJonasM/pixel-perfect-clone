import { useState, type FormEvent } from "react";
import { UserPlus, Users } from "lucide-react";
import { addGuardian, updatePet } from "@/services/petsService";
import type { PetGuardian, PetProfile } from "@/types/pets";
import { Card, FormField, inputClass, persist, PillGroup, primaryButtonClass, secondaryButtonClass } from "./ui";

const ROLES: { value: PetGuardian["role"]; label: string }[] = [
  { value: "OWNER", label: "Dueño" },
  { value: "CO_OWNER", label: "Co-dueño" },
  { value: "CAREGIVER", label: "Cuidador" },
  { value: "VETERINARIAN", label: "Veterinario" },
];

export function GuardiansTab({ pet }: { pet: PetProfile }) {
  const [form, setForm] = useState({ name: "", contact: "", role: "CAREGIVER" as PetGuardian["role"] });
  const activeOwners = pet.guardians.filter((guardian) => guardian.role === "OWNER" && guardian.status === "ACTIVE").length;

  const toggle = (target: PetGuardian) => {
    void persist(() => updatePet(pet.id, {
      guardians: pet.guardians.map((guardian) => guardian.id === target.id
        ? { ...guardian, status: guardian.status === "ACTIVE" ? "REVOKED" : "ACTIVE" }
        : guardian),
    }));
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await persist(
      () => addGuardian(pet.id, { ...form, name: form.name.trim(), status: "ACTIVE" }),
      "Guardián agregado.",
    );
    if (saved) setForm((current) => ({ ...current, name: "", contact: "" }));
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card title="Guardianes y Familia" description="Quién puede cuidar y responder por la mascota." icon={<Users className="h-5 w-5" />}>
        <ul className="space-y-2">
          {pet.guardians.map((guardian) => {
            const active = guardian.status === "ACTIVE";
            const lastOwner = active && guardian.role === "OWNER" && activeOwners === 1;
            return (
              <li key={guardian.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 px-3 py-3 dark:border-white/10">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{guardian.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ROLES.find((role) => role.value === guardian.role)?.label}{guardian.contact ? ` · ${guardian.contact}` : ""}{active ? "" : " · Acceso revocado"}</p>
                </div>
                <button type="button" disabled={lastOwner} title={lastOwner ? "Debe quedar al menos un dueño activo" : undefined} onClick={() => toggle(guardian)} className={`${secondaryButtonClass} px-3 py-1.5 text-xs`}>
                  {active ? "Revocar" : "Reactivar"}
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Agregar guardián" icon={<UserPlus className="h-5 w-5" />}>
        <form onSubmit={(event) => void add(event)} className="space-y-4">
          <PillGroup label="Rol" value={form.role} choices={ROLES} onChange={(role) => setForm((current) => ({ ...current, role }))} />
          <FormField label="Nombre" htmlFor="guardian-name">
            <input id="guardian-name" required pattern=".*\S.*" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className={inputClass} />
          </FormField>
          <FormField label="Contacto" htmlFor="guardian-contact">
            <input id="guardian-contact" required value={form.contact} onChange={(event) => setForm((current) => ({ ...current, contact: event.target.value }))} placeholder="Teléfono o correo" className={inputClass} />
          </FormField>
          <div className="flex justify-end"><button type="submit" className={primaryButtonClass}>Agregar guardián</button></div>
        </form>
      </Card>
    </div>
  );
}
