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

/** Curved "send it around" arrow with a small trail. */
export function ShareIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13.5 3.5 21 10.5l-7.5 7v-4.2c-4.6-.2-8 1.4-10.5 5.2.5-6.4 4.3-10.6 10.5-11V3.5Z" />
      <path d="M2.5 9.5 4 8M3.5 4.5 6 4" opacity=".55" />
    </svg>
  );
}
