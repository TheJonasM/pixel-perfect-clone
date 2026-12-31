import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { CircleCheck, Clock, MapPin, MessageCircle, Phone, QrCode, ScanLine, ShieldCheck, Star } from "lucide-react";
import { PetPhoto } from "@/components/PetPhoto";
import { FormField, inputClass, labelClass, PillGroup, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { createBooking } from "@/services/organizationsService";
import { listPets } from "@/services/petsService";
import type { Organization, OrganizationBooking } from "@/types/organizations";
import type { PetProfile } from "@/types/pets";
import { DateTimePicker, formatDate, toKey } from "./DateTimePicker";
import { ModalShell, openStatus, OrgImage, VerifiedTitle } from "./shared";

const FORM_ID = "org-booking-form";
const TABS = [
  { value: "info", label: "Información general" },
  { value: "booking", label: "Agendar servicio" },
] as const;

const heroPill =
  "inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/50 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md";

export function OrganizationDetailModal({ org, focusBooking, onClose }: {
  org: Organization;
  focusBooking: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"info" | "booking">(focusBooking ? "booking" : "info");
  const [pets, setPets] = useState<PetProfile[] | null>(null);
  const [petId, setPetId] = useState("");
  const [service, setService] = useState(org.services[0]!);
  const [date, setDate] = useState(() => toKey(new Date()));
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<OrganizationBooking | null>(null);

  useEffect(() => {
    listPets().then((items) => {
      setPets(items);
      setPetId(items[0]?.id ?? "");
    }).catch((reason: unknown) => {
      console.error("No se pudieron cargar las mascotas.", reason);
      setPets([]);
      setError("No se pudieron cargar tus mascotas.");
    });
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const pet = pets?.find((item) => item.id === petId);
    if (!pet) return;
    if (!date || !time) {
      setError("Elige una fecha y una franja horaria.");
      return;
    }
    try {
      setBooking(createBooking({ organizationId: org.id, petId: pet.id, petName: pet.name, service, date, time, note: note.trim() }));
      setError("");
    } catch (reason) {
      console.error("No se pudo guardar la solicitud.", reason);
      setError("No se pudo guardar la solicitud. Intenta de nuevo.");
    }
  };

  return (
    <ModalShell
      title={<VerifiedTitle as="h2" name={org.name} verified={org.verified} placement="bottom" />}
      description={`${org.neighborhood} · ${openStatus(org)} · ${org.responseTime}`}
      scrollKey={tab}
      onClose={onClose}
      subheader={
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1 dark:bg-white/[0.06]">
          {TABS.map((item) => (
            <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} onClick={() => setTab(item.value)} className={`rounded-full px-3 py-2 text-xs font-bold transition ${tab === item.value ? "bg-white text-slate-900 shadow-sm dark:bg-violet-500/30 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"}`}>
              {item.label}
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <a href={`tel:${org.phone.replace(/\s/g, "")}`} className={secondaryButtonClass}><Phone className="h-4 w-4" /> Llamar</a>
          <a href={`https://wa.me/${org.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={secondaryButtonClass}><MessageCircle className="h-4 w-4" /> WhatsApp</a>
          {/* Distinct keys: a reused DOM node would turn the tab switch click into a submit. */}
          {booking && tab === "booking" ? (
            <button key="done" type="button" onClick={onClose} className={primaryButtonClass}>Listo</button>
          ) : tab === "info" ? (
            <button key="go" type="button" onClick={() => setTab("booking")} className={primaryButtonClass}>Agendar servicio</button>
          ) : (
            <button key="submit" type="submit" form={FORM_ID} disabled={!pets?.length} className={primaryButtonClass}>Solicitar cita</button>
          )}
        </>
      }
    >
      {tab === "info" ? (
        <div role="tabpanel" className="space-y-5">
          <div className="relative h-52 overflow-hidden rounded-2xl sm:h-60">
            <OrgImage org={org} />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-950/80 to-transparent" />
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-2">
              <span className={heroPill}><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {org.rating.toFixed(1)} · {org.reviewsCount} reseñas</span>
              {org.verified ? <span className={heroPill}><ShieldCheck className="h-3.5 w-3.5 text-violet-300" /> Aliado Verificado</span> : null}
              {org.isSafePoint ? <span className={heroPill}><QrCode className="h-3.5 w-3.5 text-violet-300" /> Punto Seguro QR</span> : null}
              {org.hasMicrochipReader ? <span className={heroPill}><ScanLine className="h-3.5 w-3.5 text-emerald-300" /> Lector de microchip</span> : null}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300">{org.description}</p>

          <div className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> {org.address}, {org.neighborhood}, La Ceja</p>
            <p className="flex items-start gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" /> {org.hoursText}</p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Servicios</h3>
            <ul className="flex flex-wrap gap-1.5">
              {org.services.map((item) => (
                <li key={item} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : booking ? (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-200">
          <CircleCheck className="h-5 w-5 shrink-0" />
          <p>
            <strong className="block">Solicitud guardada</strong>
            {booking.service} para {booking.petName}: {formatDate(booking.date)}, {booking.time}. Es una demo: aún no se envía al aliado, así que en una urgencia llama directamente.
          </p>
        </div>
      ) : (
        <form role="tabpanel" id={FORM_ID} onSubmit={submit} className="space-y-4">
          {pets === null ? (
            <p className="text-sm text-slate-500">Cargando mascotas…</p>
          ) : pets.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Aún no tienes mascotas registradas. <Link to="/pets" className="font-bold text-violet-600 dark:text-violet-300">Registrar una</Link>
            </p>
          ) : (
            <fieldset className="min-w-0">
              <legend className={labelClass}>Mascota</legend>
              <div className="flex flex-wrap gap-2 p-0.5">
                {pets.map((pet) => (
                  <button key={pet.id} type="button" aria-pressed={petId === pet.id} onClick={() => setPetId(pet.id)} className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-xs font-bold transition ${petId === pet.id ? "border-violet-500 bg-violet-50 text-violet-800 ring-2 ring-violet-500/30 dark:bg-violet-500/25 dark:text-violet-100" : "border-slate-200/95 text-slate-600 hover:border-violet-300 dark:border-white/12 dark:text-slate-300"}`}>
                    <PetPhoto src={pet.photoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                    {pet.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <PillGroup label="Tipo de servicio" value={service} onChange={setService} choices={org.services.map((item) => ({ value: item, label: item }))} />
          <DateTimePicker date={date} time={time} allowImmediate={org.is24h} onChange={(nextDate, nextTime) => { setDate(nextDate); setTime(nextTime); setError(""); }} />
          <FormField label="Nota breve (opcional)" htmlFor="booking-note">
            <textarea id="booking-note" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ej. Le asustan los ruidos fuertes" className={`${inputClass} resize-none`} />
          </FormField>
          {error ? <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p> : null}
        </form>
      )}
    </ModalShell>
  );
}
