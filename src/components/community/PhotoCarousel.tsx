import { useRef, useState, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Photo } from "./shared";

const SWIPE_PX = 40;

export function PhotoCarousel({ photos, alt, beforeAfter = false }: { photos: string[]; alt: string; beforeAfter?: boolean }) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const last = photos.length - 1;
  const go = (next: number) => setIndex(Math.max(0, Math.min(last, next)));
  const onTouchEnd = (event: TouchEvent) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0]!.clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(distance) > SWIPE_PX) go(index + (distance < 0 ? 1 : -1));
  };
  const arrow = "absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-slate-950/80";

  return (
    <div
      role="group"
      aria-roledescription="carrusel"
      aria-label={alt}
      onTouchStart={(event) => { touchStart.current = event.touches[0]!.clientX; }}
      onTouchEnd={onTouchEnd}
      className="relative overflow-hidden rounded-2xl bg-slate-950"
    >
      <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
        {photos.map((src, position) => (
          <div key={position} aria-hidden={position !== index} className="w-full shrink-0">
            <Photo src={src} alt={`${alt}: foto ${position + 1}`} className="h-80 w-full sm:h-96" />
          </div>
        ))}
      </div>
      {beforeAfter ? (
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow">{index ? "Después" : "Antes"}</span>
      ) : null}
      <span aria-live="polite" className="absolute right-3 top-3 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-white">{index + 1}/{photos.length}</span>
      {index > 0 ? (
        <button type="button" aria-label="Foto anterior" onClick={() => go(index - 1)} className={`${arrow} left-2`}><ChevronLeft className="h-5 w-5" /></button>
      ) : null}
      {index < last ? (
        <button type="button" aria-label="Foto siguiente" onClick={() => go(index + 1)} className={`${arrow} right-2`}><ChevronRight className="h-5 w-5" /></button>
      ) : null}
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {photos.map((_src, position) => (
          <button
            key={position}
            type="button"
            aria-label={`Ir a la foto ${position + 1}`}
            aria-current={position === index}
            onClick={() => go(position)}
            className={`h-2 rounded-full shadow transition-all ${position === index ? "w-5 bg-white" : "w-2 bg-white/60"}`}
          />
        ))}
      </div>
    </div>
  );
}
