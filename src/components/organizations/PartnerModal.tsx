import { useState, type ChangeEvent, type FormEvent } from "react";
import { Check, FileCheck2, FileUp, ImagePlus, Info, QrCode, ScanLine, ShieldCheck, Siren, Sparkles } from "lucide-react";
import { FormField, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/pets/ui";
import { createPartnerApplication, ORGANIZATIONS } from "@/services/organizationsService";
import type { OrganizationCategory, PartnerApplication } from "@/types/organizations";
import { accentStyle, CATEGORY_ACCENT, CATEGORY_META, ModalShell, type AccentKey } from "./shared";

const FORM_ID = "org-partner-form";
const STEPS = ["Empresa", "Respaldo legal", "Operación y acuerdo"];

const initialForm = {
  businessName: "",
  legalName: "",
  category: "veterinary" as OrganizationCategory,
  cityNeighborhood: "",
  address: "",
  website: "",
  logoDataUrl: "",
  taxId: "",
  legalRep: "",
  professionalCard: "",
  email: "",
  phone: "",
  documentName: "",
  openingHours: "",
  description: "",
  is24h: false,
  isSafePoint: false,
  hasMicrochipReader: false,
  acceptedDeclaration: false,
};

type TextKey = "businessName" | "legalName" | "cityNeighborhood" | "address" | "website" | "taxId" | "legalRep" | "professionalCard" | "email" | "phone" | "openingHours";

const CAPABILITIES: { key: "is24h" | "isSafePoint" | "hasMicrochipReader"; label: string; hint: string; icon: typeof Siren; accent: AccentKey }[] = [
  { key: "is24h", label: "Urgencias 24h", hint: "Atención de día y de noche.", icon: Siren, accent: "emergency" },
  { key: "isSafePoint", label: "Punto Seguro QR", hint: "Recibes mascotas encontradas.", icon: QrCode, accent: "safe_point" },
  { key: "hasMicrochipReader", label: "Lector de microchip", hint: "Identificas mascotas con chip.", icon: ScanLine, accent: "shelter" },
];

const CONFIRMATION_STAGES = ["Solicitud recibida", "Auditoría documental", "Contacto y activación del sello"];

const uploadZone =
  "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-300/90 bg-slate-50/70 p-4 text-center transition-colors hover:border-violet-400 dark:border-white/15 dark:bg-white/[0.025] sm:flex-row sm:text-left";

/** Downscales the logo so its data URL fits comfortably in localStorage. */
async function readLogo(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar la imagen.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function PartnerModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(0);
  const [application, setApplication] = useState<PartnerApplication | null>(null);
  const [error, setError] = useState("");

  const update = <K extends keyof typeof initialForm>(key: K, value: (typeof initialForm)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const goTo = (next: number) => {
    setError("");
    setStep(next);
  };

  const onLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      update("logoDataUrl", await readLogo(file));
    } catch (reason) {
      console.error("No se pudo leer la imagen seleccionada.", reason);
      setError("No se pudo leer la imagen. Usa un archivo JPG o PNG.");
    }
  };

  const onDocumentChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.type.startsWith("image/")) {
      setError("El documento debe ser un PDF o una imagen.");
      return;
    }
    update("documentName", file.name);
  };

  // Each step is its own form pass, so native validation covers only the visible fields.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (step === 1 && !form.documentName) {
      setError("Adjunta la Cámara de Comercio o el RUT para continuar.");
      return;
    }
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }
    try {
      setApplication(createPartnerApplication(form));
    } catch (reason) {
      console.error("No se pudo guardar la solicitud de acreditación.", reason);
      setError("No se pudo guardar la solicitud. Intenta de nuevo.");
    }
  };

  const textField = (key: TextKey, label: string, placeholder: string, { type = "text", optional = false } = {}) => (
    <FormField label={optional ? `${label} (opcional)` : label} htmlFor={`partner-${key}`}>
      <input
        id={`partner-${key}`}
        type={type}
        required={!optional}
        pattern={type === "text" ? ".*\\S.*" : undefined}
        maxLength={120}
        value={form[key]}
        onChange={(event) => update(key, event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </FormField>
  );

  return (
    <ModalShell
      title={<h2>Acreditación de Aliado PawFinds</h2>}
      description="Proceso de verificación comercial y operativa para clínicas, tiendas y refugios"
      icon={<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-violet-500/25 dark:text-violet-200"><ShieldCheck className="h-5 w-5" /></span>}
      scrollKey={application ? "done" : step}
      closeOnBackdrop={false}
      onClose={onClose}
      subheader={application ? undefined : (
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <span className={`block h-1 rounded-full ${index <= step ? "bg-gradient-to-r from-[#F43F5E] to-[#8B5CF6]" : "bg-slate-200 dark:bg-white/10"}`} />
              <span className={`mt-1.5 flex items-center gap-1 text-[11px] font-bold ${index <= step ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>
                {index < step ? <Check className="h-3 w-3 shrink-0 text-emerald-500" /> : null}
                {index + 1}. {label}
              </span>
            </li>
          ))}
        </ol>
      )}
      footer={application ? (
        <button key="done" type="button" onClick={onClose} className={primaryButtonClass}>Entendido</button>
      ) : (
        <>
          <button key="back" type="button" onClick={() => (step === 0 ? onClose() : goTo(step - 1))} className={`${secondaryButtonClass} mr-auto`}>
            {step === 0 ? "Cancelar" : "Atrás"}
          </button>
          <button key="next" type="submit" form={FORM_ID} className={primaryButtonClass}>
            {step < STEPS.length - 1 ? "Continuar" : "Enviar solicitud"}
          </button>
        </>
      )}
    >
      {application ? (
        <div role="status" className="flex flex-col items-center gap-4 py-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300"><ShieldCheck className="h-7 w-7" /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Código de radicado</p>
            <p className="mt-1 text-2xl font-extrabold tracking-wider text-slate-900 dark:text-white">{application.radicado}</p>
          </div>
          <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
            Hemos recibido tu solicitud. Nuestro equipo de Acreditación revisará a detalle tu información y documentación legal, y se pondrá en contacto contigo en un plazo estimado de 24 a 48 horas hábiles para completar la validación.
          </p>
          <ol className="grid w-full gap-2 sm:grid-cols-3">
            {CONFIRMATION_STAGES.map((label, index) => (
              <li key={label} className={`rounded-2xl border p-3 text-xs font-bold ${index === 0 ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-300/30 dark:bg-emerald-400/10 dark:text-emerald-200" : "border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-400"}`}>
                <span className="mx-auto mb-1.5 grid h-6 w-6 place-items-center rounded-full border border-current">
                  {index === 0 ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                {index + 1}. {label}
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-slate-400">Versión demo: la solicitud se guarda solo en este dispositivo y el archivo de respaldo no se carga a ningún servidor.</p>
        </div>
      ) : (
        <form id={FORM_ID} onSubmit={submit} className="space-y-4">
          {step === 0 ? (
            <>
              <p className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-300">
                <Info className="h-4 w-4 shrink-0 text-violet-500" />
                Cada solicitud es revisada al detalle por el Equipo de Acreditación y Confianza de PawFinds. Solo los comercios validados reciben el sello de Aliado Verificado y visibilidad en el mapa.
              </p>
              <div>
                <span className={labelClass}>Logo o foto de fachada</span>
                <div className={uploadZone}>
                  {form.logoDataUrl ? (
                    <img src={form.logoDataUrl} alt="Vista previa del logo o fachada" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white text-violet-500 shadow-sm dark:bg-slate-800"><ImagePlus className="h-7 w-7" /></span>
                  )}
                  <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                    <label className={`${secondaryButtonClass} cursor-pointer focus-within:ring-2 focus-within:ring-violet-500/40`}>
                      <FileUp className="h-3.5 w-3.5" /> {form.logoDataUrl ? "Cambiar imagen" : "Subir imagen"}
                      <input type="file" accept="image/*" onChange={(event) => void onLogoChange(event)} className="sr-only" />
                    </label>
                    <button type="button" onClick={() => update("logoDataUrl", ORGANIZATIONS[0]!.coverImage)} className={secondaryButtonClass}>
                      <Sparkles className="h-3.5 w-3.5" /> Usar imagen de ejemplo
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {textField("businessName", "Nombre comercial", "Ej. Veterinaria San José")}
                {textField("legalName", "Razón social", "Ej. Servicios Veterinarios San José S.A.S.")}
              </div>
              <fieldset className="min-w-0">
                <legend className={labelClass}>Categoría</legend>
                <div className="flex flex-wrap gap-2 p-0.5">
                  {(Object.keys(CATEGORY_META) as OrganizationCategory[]).map((value) => {
                    const meta = CATEGORY_META[value];
                    const active = form.category === value;
                    return (
                      <button key={value} type="button" aria-pressed={active} style={accentStyle(CATEGORY_ACCENT[value])} onClick={() => update("category", value)} className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-bold transition ${active ? "pf-accent-soft border-(--pf-accent) ring-1 ring-(--pf-accent)" : "border-slate-200/95 text-slate-600 hover:border-(--pf-accent) dark:border-white/12 dark:text-slate-300"}`}>
                        <span className="pf-accent-soft grid h-6 w-6 place-items-center rounded-full"><meta.icon className="h-3.5 w-3.5" /></span>
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                {textField("cityNeighborhood", "Ciudad y barrio", "Ej. La Ceja, Parque Principal")}
                {textField("address", "Dirección exacta", "Ej. Calle 19 # 20-45, local 2")}
              </div>
              {textField("website", "Sitio web o Instagram", "Ej. @veterinariasanjose", { optional: true })}
            </>
          ) : step === 1 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {textField("taxId", "NIT / Registro Mercantil", "Ej. 900.123.456-7")}
                {textField("legalRep", "Representante legal o director médico", "Nombre y apellido")}
              </div>
              {textField("professionalCard", "Tarjeta profesional / Registro sanitario", "Según aplique a tu categoría", { optional: true })}
              <div className="grid gap-4 sm:grid-cols-2">
                {textField("email", "Correo corporativo", "contacto@tuempresa.com", { type: "email" })}
                {textField("phone", "Teléfono / WhatsApp comercial", "+57 300 000 0000", { type: "tel" })}
              </div>
              <div>
                <span className={labelClass}>Documento de respaldo (Cámara de Comercio o RUT)</span>
                <div className={uploadZone}>
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm dark:bg-slate-800 ${form.documentName ? "text-emerald-500" : "text-violet-500"}`}>
                    {form.documentName ? <FileCheck2 className="h-5 w-5" /> : <FileUp className="h-5 w-5" />}
                  </span>
                  <p className="min-w-0 flex-1 break-all text-sm font-semibold text-slate-700 dark:text-slate-200">{form.documentName || "PDF o imagen"}</p>
                  <label className={`${secondaryButtonClass} cursor-pointer focus-within:ring-2 focus-within:ring-violet-500/40`}>
                    {form.documentName ? "Reemplazar" : "Adjuntar documento"}
                    <input type="file" accept="application/pdf,image/*" onChange={onDocumentChange} className="sr-only" />
                  </label>
                </div>
              </div>
            </>
          ) : (
            <>
              {textField("openingHours", "Horario habitual de atención", "Ej. Lunes a sábado, 8:00 a. m. a 6:00 p. m.")}
              <FormField label="Descripción breve de servicios" htmlFor="partner-description">
                <textarea id="partner-description" required rows={3} maxLength={400} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Ej. Consulta general, vacunación y cirugía menor, con equipo médico titulado y salas separadas para perros y gatos." className={`${inputClass} resize-none`} />
              </FormField>
              <fieldset className="min-w-0">
                <legend className={labelClass}>Capacidades</legend>
                <div className="grid gap-2 p-0.5 sm:grid-cols-3">
                  {CAPABILITIES.map((item) => {
                    const active = form[item.key];
                    return (
                      <button key={item.key} type="button" aria-pressed={active} style={accentStyle(item.accent)} onClick={() => update(item.key, !active)} className={`relative rounded-2xl border p-3 text-left transition ${active ? "border-(--pf-accent) shadow-[0_0_0_2px_var(--pf-accent),0_10px_26px_-10px_var(--pf-accent)]" : "border-slate-200/90 hover:border-(--pf-accent) dark:border-white/10"}`}>
                        <span className="pf-accent-soft grid h-9 w-9 place-items-center rounded-xl"><item.icon className="h-4 w-4" /></span>
                        {active ? <Check className="absolute right-3 top-3 h-4 w-4 text-(--pf-accent)" /> : null}
                        <span className="mt-2 block text-sm font-bold text-slate-800 dark:text-slate-100">{item.label}</span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">{item.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200/90 p-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                <input type="checkbox" required checked={form.acceptedDeclaration} onChange={(event) => update("acceptedDeclaration", event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-violet-600" />
                Declaro que la información comercial y legal es verídica y autorizo a PawFinds a auditar estos datos antes de aprobar mi acreditación
              </label>
            </>
          )}
          {error ? <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p> : null}
        </form>
      )}
    </ModalShell>
  );
}
