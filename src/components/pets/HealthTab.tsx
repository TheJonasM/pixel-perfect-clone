import { useState, type FormEvent } from "react";
import { CalendarDays, Check, HeartPulse, Plus } from "lucide-react";
import { addHealthReminder, toggleHealthReminder, updatePet } from "@/services/petsService";
import type { PetHealthReminder, PetProfile } from "@/types/pets";
import { Card, FormField, inputClass, persist, PillGroup, primaryButtonClass } from "./ui";

const REMINDER_TYPES: { value: PetHealthReminder["type"]; label: string }[] = [
  { value: "vaccine", label: "Vacuna" },
  { value: "deworming", label: "Desparasitación" },
  { value: "medication", label: "Medicamento" },
  { value: "grooming", label: "Aseo" },
];

const toList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);

export function HealthTab({ pet }: { pet: PetProfile }) {
  const [form, setForm] = useState({
    ...pet.emergency,
    allergies: pet.emergency.allergies.join(", "),
    medications: pet.emergency.medications.join(", "),
  });
  const [reminder, setReminder] = useState({ type: "vaccine" as PetHealthReminder["type"], title: "", dueDate: "" });

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void persist(() => updatePet(pet.id, {
      emergency: { ...form, allergies: toList(form.allergies), medications: toList(form.medications) },
    }), "Perfil de emergencia guardado.");
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await persist(
      () => addHealthReminder(pet.id, { ...reminder, title: reminder.title.trim(), completed: false }),
      "Recordatorio agregado.",
    );
    if (saved) setReminder((current) => ({ ...current, title: "", dueDate: "" }));
  };

  const field = (key: keyof typeof form, label: string, multiline = false, placeholder = "") => (
    <FormField label={label} htmlFor={`health-${key}`}>
      {multiline
        ? <textarea id={`health-${key}`} rows={2} placeholder={placeholder} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className={`${inputClass} resize-none`} />
        : <input id={`health-${key}`} placeholder={placeholder} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className={inputClass} />}
    </FormField>
  );

  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card title="Emergencia y veterinario" icon={<HeartPulse className="h-5 w-5" />}>
        <form onSubmit={save} className="space-y-4">
          {field("temperament", "Temperamento", true)}
          {field("approachNotes", "Cómo acercarse", true)}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("allergies", "Alergias", false, "Separadas por comas")}
            {field("medications", "Medicamentos", false, "Separados por comas")}
          </div>
          {field("medicalConditions", "Condiciones médicas", true)}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("vetName", "Veterinario o clínica")}
            {field("vetPhone", "Teléfono veterinario")}
            {field("emergencyContactName", "Contacto de emergencia")}
            {field("emergencyContactPhone", "Teléfono de contacto")}
          </div>
          <div className="flex justify-end"><button type="submit" className={primaryButtonClass}>Guardar perfil</button></div>
        </form>
      </Card>

      <Card title="Carnet de Salud y Recordatorios" icon={<CalendarDays className="h-5 w-5" />}>
        <ul className="space-y-2">
          {pet.healthReminders.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 px-3 py-2.5 dark:border-white/10">
              <button
                type="button"
                aria-pressed={item.completed}
                aria-label={`${item.completed ? "Marcar pendiente" : "Completar"}: ${item.title}`}
                onClick={() => void persist(() => toggleHealthReminder(pet.id, item.id))}
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition ${item.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent hover:border-violet-400 hover:text-violet-400 dark:border-white/20"}`}
              >
                <Check className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold ${item.completed ? "text-slate-400 line-through" : "text-slate-800 dark:text-slate-100"}`}>{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{REMINDER_TYPES.find((type) => type.value === item.type)?.label} · {item.dueDate}</p>
              </div>
            </li>
          ))}
          {pet.healthReminders.length === 0 ? <li className="text-sm text-slate-500 dark:text-slate-400">Sin recordatorios por ahora.</li> : null}
        </ul>
        <form onSubmit={(event) => void add(event)} className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
          <PillGroup label="Tipo" value={reminder.type} choices={REMINDER_TYPES} onChange={(type) => setReminder((current) => ({ ...current, type }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Título" htmlFor="reminder-title">
              <input id="reminder-title" required pattern=".*\S.*" value={reminder.title} onChange={(event) => setReminder((current) => ({ ...current, title: event.target.value }))} placeholder="Ej. Vacuna antirrábica" className={inputClass} />
            </FormField>
            <FormField label="Fecha" htmlFor="reminder-date">
              <input id="reminder-date" type="date" required value={reminder.dueDate} onChange={(event) => setReminder((current) => ({ ...current, dueDate: event.target.value }))} className={`${inputClass} dark:[color-scheme:dark]`} />
            </FormField>
          </div>
          <div className="flex justify-end"><button type="submit" className={primaryButtonClass}><Plus className="h-4 w-4" /> Agregar recordatorio</button></div>
        </form>
      </Card>
    </div>
  );
}
