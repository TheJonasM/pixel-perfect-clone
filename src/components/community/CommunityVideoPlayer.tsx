import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import {
  Captions, CaptionsOff, Maximize, Minimize, PawPrint, Pause, PictureInPicture2, Play, RectangleHorizontal,
  RotateCcw, RotateCw, Volume2, VolumeX, X,
} from "lucide-react";
import { getCommunityPrefs, useCommunityPrefs } from "@/lib/communityPrefs";
import type { CommunityVideo } from "@/types/community";
import { notify, useDismiss } from "./shared";
import {
  activeCue, formatTime, pauseOtherVideos, playSafely, prefersReducedMotion, setMiniVideo, useMiniVideo, useModalCount,
} from "./videoStore";

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];
const buttonClass = "grid h-8 w-8 shrink-0 place-items-center rounded-full text-white transition hover:bg-white/15 focus-visible:bg-white/15 disabled:cursor-default disabled:opacity-40";
const popoverClass = "absolute bottom-full right-0 z-20 mb-2 rounded-2xl border border-white/10 bg-slate-900/95 p-1.5 text-white shadow-xl";

function Control({ label, tip = label, onClick, children, ...rest }: {
  label: string;
  tip?: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  "aria-pressed"?: boolean;
  "aria-expanded"?: boolean;
}) {
  return (
    <button type="button" aria-label={label} data-tip={tip} onClick={onClick} className={`pf-tip pf-tip-top ${buttonClass}`} {...rest}>
      {children}
    </button>
  );
}

/**
 * `feed` autoplays while on screen, `theater` takes window-level shortcuts
 * and `preview` only plays on demand inside the composers.
 */
export function CommunityVideoPlayer({ video, label, variant = "feed", startAt, isTopLayer, onTheater, onTime }: {
  video: CommunityVideo;
  label: string;
  variant?: "feed" | "theater" | "preview";
  startAt?: number | undefined;
  /** Theater only: whether its modal is the one on top. */
  isTopLayer?: () => boolean;
  onTheater?: (time: number) => void;
  onTime?: (time: number) => void;
}) {
  const prefs = useCommunityPrefs();
  const modalCount = useModalCount();
  const mini = useMiniVideo();
  const frameRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const speedRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  /** What the viewer last asked for, so autoplay never overrides it. */
  const intent = useRef<"play" | "pause" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSec);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(variant !== "theater");
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [menu, setMenu] = useState<"speed" | "pip" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  useDismiss(menu === "speed", () => setMenu(null), speedRef);
  useDismiss(menu === "pip", () => setMenu(null), pipRef);

  const inMini = variant === "feed" && mini?.video.id === video.id;
  const blocked = variant === "feed" && (modalCount > 0 || inMini);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.muted = variant !== "theater";
    if (variant === "theater") playSafely(element);
  }, [variant]);

  useEffect(() => {
    const element = ref.current;
    if (!element || variant !== "feed") return undefined;
    if (blocked) {
      element.pause();
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      if (entry.intersectionRatio < 0.6) {
        if (document.pictureInPictureElement !== element && !document.fullscreenElement) element.pause();
        return;
      }
      if (intent.current === "pause") return;
      if (intent.current === "play") return playSafely(element);
      if (getCommunityPrefs().videoAutoplay && !prefersReducedMotion()) {
        element.muted = true;
        playSafely(element);
      } else {
        element.pause();
      }
    }, { threshold: [0, 0.6] });
    observer.observe(element);
    return () => observer.disconnect();
  }, [variant, blocked, prefs.videoAutoplay, failed]);

  useEffect(() => {
    const element = ref.current;
    if (element && startAt !== undefined && element.readyState > 0) element.currentTime = startAt;
  }, [startAt]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = () => {
    const element = ref.current;
    if (!element) return;
    if (element.paused) {
      intent.current = "play";
      playSafely(element);
    } else {
      intent.current = "pause";
      element.pause();
    }
  };
  const seek = (next: number) => {
    const element = ref.current;
    if (!element) return;
    const clamped = Math.min(Math.max(next, 0), element.duration || duration);
    element.currentTime = clamped;
    setTime(clamped);
  };
  const skip = (delta: number) => seek((ref.current?.currentTime ?? 0) + delta);
  const toggleMute = () => {
    const element = ref.current;
    if (!element) return;
    if (element.muted || element.volume === 0) {
      element.muted = false;
      if (element.volume === 0) element.volume = 1;
    } else {
      element.muted = true;
    }
  };
  const changeVolume = (next: number) => {
    const element = ref.current;
    if (!element) return;
    element.volume = next;
    element.muted = next === 0;
  };
  const changeSpeed = (next: number) => {
    if (ref.current) ref.current.playbackRate = next;
    setSpeed(next);
    setMenu(null);
  };
  const toggleFullscreen = () => {
    const request = document.fullscreenElement ? document.exitFullscreen() : frameRef.current?.requestFullscreen();
    request?.catch((error: unknown) => {
      console.error("No se pudo cambiar a pantalla completa.", error);
      notify("Este navegador no permite la pantalla completa.", "error");
    });
  };
  const openMini = () => {
    setMenu(null);
    ref.current?.pause();
    setMiniVideo({ video, label, startAt: ref.current?.currentTime ?? 0 });
  };
  const browserPip = () => {
    setMenu(null);
    ref.current?.requestPictureInPicture().catch((error: unknown) => {
      console.error("No se pudo abrir Picture-in-Picture.", error);
      notify("No se pudo abrir la ventana flotante.", "error");
    });
  };

  /** Space, M and the arrows; buttons and sliders keep their native keys. */
  const handleKey = (event: KeyboardEvent | ReactKeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.ctrlKey || event.metaKey || event.altKey || target.closest("textarea, select, [contenteditable], input:not([type=range])")) return;
    if (event.key === " ") {
      if (target.closest("button, a, [role=button]")) return;
      toggle();
    } else if (event.key === "m" || event.key === "M") {
      toggleMute();
    } else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !target.closest("input")) {
      skip(event.key === "ArrowLeft" ? -5 : 5);
    } else {
      return;
    }
    event.preventDefault();
  };
  const keyRef = useRef(handleKey);
  keyRef.current = handleKey;

  useEffect(() => {
    if (variant !== "theater") return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (!event.defaultPrevented && (isTopLayer?.() ?? true)) keyRef.current(event);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant, isTopLayer]);

  if (failed) {
    return (
      <div className="grid aspect-video w-full place-items-center rounded-2xl bg-gradient-to-br from-rose-200 to-violet-300 p-4 text-center text-sm font-semibold text-violet-900 dark:from-rose-500/30 dark:to-violet-600/40 dark:text-white">
        <span className="flex flex-col items-center gap-2">
          <PawPrint className="h-9 w-9" />
          {video.mediaUrl.startsWith("blob:") ? "Este video solo está disponible durante la sesión en que se subió" : "El video no está disponible"}
        </span>
      </div>
    );
  }

  const cue = captionsOn ? activeCue(video.captions, time) : undefined;
  const silent = muted || volume === 0;
  const theater = variant === "theater";

  return (
    <div
      ref={frameRef}
      tabIndex={0}
      role="group"
      aria-label={`Reproductor de video: ${label}`}
      {...(theater ? {} : { onKeyDown: handleKey })}
      className={`group/player relative flex w-full flex-col justify-center overflow-hidden bg-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${theater ? "h-full min-h-0" : "rounded-2xl"}`}
    >
      <video
        ref={ref}
        data-pf-video
        src={video.mediaUrl}
        {...(video.thumbnailUrl ? { poster: video.thumbnailUrl } : {})}
        loop
        playsInline
        preload="metadata"
        onClick={toggle}
        onPlay={(event) => { setPlaying(true); setStarted(true); pauseOtherVideos(event.currentTarget); }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => { setTime(event.currentTarget.currentTime); onTime?.(event.currentTarget.currentTime); }}
        onVolumeChange={(event) => { setMuted(event.currentTarget.muted); setVolume(event.currentTarget.volume); }}
        onLoadedMetadata={(event) => {
          if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
          if (startAt) event.currentTarget.currentTime = startAt;
        }}
        onError={() => setFailed(true)}
        className={fullscreen || theater ? "h-full min-h-0 w-full object-contain" : "max-h-[28rem] min-h-56 w-full object-contain"}
      />

      {cue ? (
        <p className="pointer-events-none absolute inset-x-3 bottom-20 text-center">
          <span className="rounded-md bg-slate-950/80 box-decoration-clone px-2 py-0.5 text-sm font-semibold text-white">{cue}</span>
        </p>
      ) : null}

      {inMini ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-slate-950/85 text-center text-sm font-semibold text-white">
          <span className="space-y-3">
            <span className="block">Reproduciendo en el mini-reproductor</span>
            <button type="button" onClick={() => setMiniVideo(null)} className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold hover:bg-white/25">Volver a la publicación</button>
          </span>
        </div>
      ) : !playing ? (
        <button type="button" aria-label="Reproducir video" onClick={toggle} className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-slate-950/70 text-white ring-2 ring-white/70 transition hover:scale-110 motion-reduce:hover:scale-100">
          <Play className="h-7 w-7 translate-x-0.5 fill-current" />
        </button>
      ) : null}

      <div className={`absolute inset-x-0 bottom-0 space-y-1 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent px-2 pb-2 pt-6 transition-opacity ${playing && started && !menu ? "opacity-100 sm:opacity-0 sm:focus-within:opacity-100 sm:group-hover/player:opacity-100" : "opacity-100"}`}>
        <input
          type="range"
          aria-label="Posición del video"
          aria-valuetext={`${formatTime(time)} de ${formatTime(duration)}`}
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(time, duration || 1)}
          onChange={(event) => seek(Number(event.target.value))}
          className="block h-1.5 w-full cursor-pointer accent-violet-400"
        />
        <div className="flex flex-wrap items-center gap-0.5">
          <Control label={playing ? "Pausar" : "Reproducir"} onClick={toggle}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Control>
          <Control label="Retroceder 5 segundos" tip="-5 s" onClick={() => skip(-5)}><RotateCcw className="h-4 w-4" /></Control>
          <Control label="Avanzar 5 segundos" tip="+5 s" onClick={() => skip(5)}><RotateCw className="h-4 w-4" /></Control>
          <span className="px-1 text-[11px] font-semibold tabular-nums text-white">{formatTime(time)} / {formatTime(duration)}</span>
          <span className="flex-1" />
          <Control label={silent ? "Activar sonido" : "Silenciar"} onClick={toggleMute}>{silent ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</Control>
          <input type="range" aria-label="Volumen" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(event) => changeVolume(Number(event.target.value))} className="hidden h-1 w-16 cursor-pointer accent-white sm:block" />
          <div ref={speedRef} className="relative">
            <Control label={`Velocidad ${speed}x`} tip="Velocidad" aria-expanded={menu === "speed"} onClick={() => setMenu(menu === "speed" ? null : "speed")}>
              <span className="text-[11px] font-extrabold">{speed}x</span>
            </Control>
            {menu === "speed" ? (
              <div role="group" aria-label="Velocidad de reproducción" className={`${popoverClass} flex gap-1`}>
                {SPEEDS.map((value) => (
                  <button key={value} type="button" aria-pressed={speed === value} onClick={() => changeSpeed(value)} className={`rounded-xl px-2 py-1.5 text-[11px] font-bold ${speed === value ? "bg-violet-500" : "hover:bg-white/15"}`}>
                    {value}x
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <Control label={video.captions.length ? "Subtítulos" : "Sin subtítulos"} tip={video.captions.length ? "CC" : "Sin subtítulos"} disabled={!video.captions.length} aria-pressed={captionsOn && video.captions.length > 0} onClick={() => setCaptionsOn((value) => !value)}>
            {captionsOn && video.captions.length ? <Captions className="h-4 w-4" /> : <CaptionsOff className="h-4 w-4" />}
          </Control>
          {variant !== "preview" ? (
            <div ref={pipRef} className="relative">
              <Control label="Mini-reproductor" aria-expanded={menu === "pip"} onClick={() => setMenu(menu === "pip" ? null : "pip")}><PictureInPicture2 className="h-4 w-4" /></Control>
              {menu === "pip" ? (
                <div className={`${popoverClass} w-52 space-y-1 text-xs font-semibold`}>
                  {variant === "feed" ? <button type="button" onClick={openMini} className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/15">Mini-reproductor en PawFinds</button> : null}
                  {document.pictureInPictureEnabled ? (
                    <button type="button" onClick={browserPip} className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/15">Ventana flotante (PiP)</button>
                  ) : variant === "theater" ? <p className="px-3 py-2 text-white/70">Tu navegador no admite PiP.</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {onTheater ? (
            <Control label="Modo Teatro" onClick={() => { ref.current?.pause(); onTheater(ref.current?.currentTime ?? 0); }}><RectangleHorizontal className="h-4 w-4" /></Control>
          ) : null}
          <Control label={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Control>
        </div>
      </div>
    </div>
  );
}

/** Floating player anchored bottom-left, away from Rastro. */
export function MiniPlayerHost() {
  const mini = useMiniVideo();
  const modalCount = useModalCount();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (modalCount > 0) ref.current?.pause();
  }, [modalCount]);
  // Leaving the community closes the floating player.
  useEffect(() => () => setMiniVideo(null), []);

  if (!mini) return null;
  const toggle = () => {
    const element = ref.current;
    if (!element) return;
    if (element.paused) playSafely(element);
    else element.pause();
  };

  return (
    <aside aria-label="Mini-reproductor" className="pf-rise fixed bottom-20 left-3 z-[1200] w-64 overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl sm:w-72 lg:bottom-4 lg:left-[17rem]">
      <video
        key={mini.video.id}
        ref={ref}
        data-pf-video
        src={mini.video.mediaUrl}
        loop
        playsInline
        onClick={toggle}
        onLoadedMetadata={(event) => { event.currentTarget.currentTime = mini.startAt; playSafely(event.currentTarget); }}
        onPlay={(event) => { setPlaying(true); pauseOtherVideos(event.currentTarget); }}
        onPause={() => setPlaying(false)}
        className="aspect-video w-full object-contain"
      />
      <div className="flex items-center gap-1 px-2 py-1.5">
        <Control label={playing ? "Pausar" : "Reproducir"} onClick={toggle}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Control>
        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{mini.label}</p>
        <Control label="Cerrar mini-reproductor" tip="Cerrar" onClick={() => setMiniVideo(null)}><X className="h-4 w-4" /></Control>
      </div>
    </aside>
  );
}
