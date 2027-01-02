import { useState } from "react";
import { Languages } from "lucide-react";
import { translateToSpanish } from "@/services/communityService";

const HASHTAG = /(#[\p{L}\p{N}_]+)/u;

/** Text with an on-demand Spanish version when it was written in another language. */
export function TranslatableText({ text, translation, className = "", onHashtag }: {
  text: string;
  translation?: string | undefined;
  className?: string;
  onHashtag?: (tag: string) => void;
}) {
  const [showing, setShowing] = useState(false);
  const spanish = translation ?? translateToSpanish(text);
  const shown = showing && spanish ? spanish : text;

  return (
    <div>
      <p key={String(showing)} lang={spanish && !showing ? "en" : "es"} className={`${className} ${showing ? "pf-rise" : ""}`}>
        {onHashtag
          // Splitting on a capture group leaves the hashtags at the odd positions.
          ? shown.split(HASHTAG).map((part, index) => index % 2 ? (
            <button key={index} type="button" onClick={() => onHashtag(part)} className="font-bold text-violet-600 hover:underline dark:text-violet-300">{part}</button>
          ) : part)
          : shown}
      </p>
      {spanish ? (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={showing}
            data-tip={showing ? "Ver el texto original" : "Traducir al español"}
            onClick={() => setShowing((value) => !value)}
            className="pf-tip -ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold text-violet-600 transition hover:bg-violet-50 active:scale-95 dark:text-violet-300 dark:hover:bg-violet-500/15"
          >
            <Languages className="h-3.5 w-3.5" /> {showing ? "Ver original" : "Traducir"}
          </button>
          <span role="status" className="text-[11px] text-slate-400">{showing ? "Traducido automáticamente" : ""}</span>
        </div>
      ) : null}
    </div>
  );
}
