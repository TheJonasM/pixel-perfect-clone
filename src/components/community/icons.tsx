import { useId } from "react";

/** Paw of the PawFinds logo (public/favicon.svg). */
const PAW_PATH =
  "M234.5 92.9c14.3 42.9-.3 86.2-32.6 96.8s-70.1-15.6-84.4-58.5 .3-86.2 32.6-96.8 70.1 15.6 84.4 58.5zM100.4 198.6c18.9 32.4 14.3 70.1-10.2 84.1s-59.7-.9-78.5-33.3-14.3-70.1 10.2-84.1 59.7 .9 78.5 33.3zM69.2 401.2C121.6 259.9 214.7 224 256 224s134.4 35.9 186.8 177.2c3.6 9.7 5.2 20.1 5.2 30.5l0 1.6c0 25.8-20.9 46.7-46.7 46.7-11.5 0-22.9-1.4-34-4.2l-88-22c-15.3-3.8-31.3-3.8-46.6 0l-88 22c-11.1 2.8-22.5 4.2-34 4.2-25.8 0-46.7-20.9-46.7-46.7l0-1.6c0-10.4 1.6-20.8 5.2-30.5zM421.8 282.7c-24.5-14-29.1-51.7-10.2-84.1s54-47.3 78.5-33.3 29.1 51.7 10.2 84.1-54 47.3-78.5 33.3zM310.1 189.7c-32.3-10.6-46.9-53.9-32.6-96.8s52.1-69.1 84.4-58.5 46.9 53.9 32.6 96.8-52.1 69.1-84.4 58.5z";

export function PawFindsReactionIcon({ variant = "gradient", className = "h-4 w-4" }: { variant?: "gradient" | "white" | "outline"; className?: string }) {
  const gradientId = `pf-paw-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const outline = variant === "outline";
  return (
    <svg aria-hidden="true" viewBox="-24 -8 560 528" className={className}>
      {variant === "gradient" ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F43F5E" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      ) : null}
      <path
        d={PAW_PATH}
        fill={outline ? "none" : variant === "white" ? "#fff" : `url(#${gradientId})`}
        stroke={outline ? "currentColor" : "none"}
        strokeWidth={outline ? 38 : 0}
        strokeLinejoin="round"
      />
    </svg>
  );
}

type IconProps = { variant?: "gradient" | "white" | "outline"; className?: string };

const BONE_PATH =
  "M7 9.5h10a2.5 2.5 0 1 1 3.4 2.5 2.5 2.5 0 1 1-3.4 2.5H7a2.5 2.5 0 1 1-3.4-2.5 2.5 2.5 0 1 1 3.4-2.5z";
const SPARKLES = "M5 1.5l.9 2.6 2.6.9-2.6.9L5 8.5l-.9-2.6L1.5 5l2.6-.9zM19 15.8l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z";

/** Golden treat with sparkles, for "¡Qué alegría!". */
export function TreatReactionIcon({ variant = "gradient", className = "h-4 w-4" }: IconProps) {
  const gradientId = `pf-treat-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const outline = variant === "outline";
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      {variant === "gradient" ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FCD34D" />
            <stop offset="0.55" stopColor="#F59E0B" />
            <stop offset="1" stopColor="#B45309" />
          </linearGradient>
        </defs>
      ) : null}
      <path
        d={BONE_PATH}
        transform="rotate(-35 12 12)"
        fill={outline ? "none" : variant === "white" ? "#fff" : `url(#${gradientId})`}
        stroke={outline ? "currentColor" : "none"}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <path d={SPARKLES} fill={outline ? "currentColor" : variant === "white" ? "#fff" : "#FBBF24"} />
    </svg>
  );
}

/** A person hugging their pet, for "¡Cuentas conmigo!". The scale trims the white margin of the artwork. */
export function CareReactionIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <span aria-hidden="true" className={`inline-block shrink-0 overflow-hidden rounded-full ${className}`}>
      <img src="/reaction-cuentas-conmigo.png" alt="" draggable={false} className="h-full w-full scale-[1.35] object-cover" />
    </span>
  );
}

type LogoProps = { className?: string };

export function WhatsAppIcon({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="12" fill="#25D366" />
      <path fill="#fff" transform="translate(4 4) scale(0.6667)" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347" />
      <path fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" d="M12 4.6a7.4 7.4 0 0 0-6.3 11.2l-1 3.6 3.7-1A7.4 7.4 0 1 0 12 4.6z" />
    </svg>
  );
}

export function InstagramIcon({ className = "h-4 w-4" }: LogoProps) {
  const gradientId = `pf-ig-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <defs>
        <radialGradient id={gradientId} gradientUnits="userSpaceOnUse" cx="6.5" cy="25.5" r="30">
          <stop offset="0" stopColor="#FFDD55" />
          <stop offset="0.1" stopColor="#FFDD55" />
          <stop offset="0.5" stopColor="#FF543E" />
          <stop offset="0.72" stopColor="#C837AB" />
          <stop offset="1" stopColor="#4F5BD5" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill={`url(#${gradientId})`} />
      <g fill="none" stroke="#fff" strokeWidth="1.8">
        <rect x="4.6" y="4.6" width="14.8" height="14.8" rx="4.4" />
        <circle cx="12" cy="12" r="3.6" />
      </g>
      <circle cx="16.4" cy="7.6" r="1.15" fill="#fff" />
    </svg>
  );
}

export function FacebookIcon({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="11.5" fill="#fff" />
      <path fill="#1877F2" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
    </svg>
  );
}

export function XIcon({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

/** Curved "send it around" arrow with a small trail. */
export function ShareIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13.5 3.5 21 10.5l-7.5 7v-4.2c-4.6-.2-8 1.4-10.5 5.2.5-6.4 4.3-10.6 10.5-11V3.5Z" />
      <path d="M2.5 9.5 4 8M3.5 4.5 6 4" opacity=".55" />
    </svg>
  );
}
