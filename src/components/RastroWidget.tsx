import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  faArrowRight, faHeadset, faMapLocationDot, faShieldHalved, faVolumeHigh, faVolumeXmark, faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { playRastroSound } from "@/lib/rastroSound";
import { askRastro } from "@/services/assistantService";

type Message = { role: "user" | "rastro"; text: string };

export function RastroWidget() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const [openingPaw, setOpeningPaw] = useState(false);
  const [entryDirection, setEntryDirection] = useState<"left" | "right">("right");
  const [introPlaying, setIntroPlaying] = useState(false);
  const [introTheme, setIntroTheme] = useState<"light" | "dark">("light");
  const lightSceneVideo = useRef<HTMLVideoElement>(null);
  const darkSceneVideo = useRef<HTMLVideoElement>(null);

  const beginChat = useCallback(() => {
    if (!open) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setEntryDirection(pathname.startsWith("/radar") ? "left" : "right");
      setOpeningPaw(!reduceMotion);
      setIntroTheme(dark ? "dark" : "light");
      setIntroPlaying(!reduceMotion);
    }
    setOpen(true);
    if (soundEnabled) playRastroSound("open");
  }, [dark, open, pathname, soundEnabled]);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    window.addEventListener("pawfinds:rastro-open", beginChat);
    return () => window.removeEventListener("pawfinds:rastro-open", beginChat);
  }, [beginChat]);

  useEffect(() => {
    if (!openingPaw) return;
    const timeoutId = window.setTimeout(() => setOpeningPaw(false), 1100);
    return () => window.clearTimeout(timeoutId);
  }, [openingPaw]);

  useEffect(() => {
    setFooterVisible(false);
    if (pathname !== "/") return;

    let cancelled = false;
    let frameId = 0;
    let footerObserver: IntersectionObserver | null = null;
    let mountObserver: MutationObserver | null = null;

    const observeFooter = () => {
      if (cancelled || footerObserver) return Boolean(footerObserver);
      const footer = document.querySelector<HTMLElement>("#pawfinds-footer")
        ?? document.querySelector<HTMLElement>("footer");
      if (!footer) return false;

      footerObserver = new IntersectionObserver(([entry]) => {
        setFooterVisible(entry?.isIntersecting ?? false);
      }, { threshold: 0.15 });
      footerObserver.observe(footer);
      mountObserver?.disconnect();
      mountObserver = null;
      return true;
    };

    frameId = window.requestAnimationFrame(() => {
      if (observeFooter()) return;
      mountObserver = new MutationObserver(() => { observeFooter(); });
      mountObserver.observe(document.body, { childList: true, subtree: true });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      footerObserver?.disconnect();
      mountObserver?.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const activeVideo = dark ? darkSceneVideo.current : lightSceneVideo.current;
    if (activeVideo) void activeVideo.play().catch(() => {});
  }, [dark, open]);

  useEffect(() => {
    if (!open || !introPlaying) return;
    if (introTheme !== (dark ? "dark" : "light")) setIntroPlaying(false);
  }, [dark, introPlaying, introTheme, open]);

  const hidden = pathname.startsWith("/login") || pathname.startsWith("/pet/") || pathname === "/report" || pathname.startsWith("/admin");
  if (hidden || !portalReady) return null;

  const launcherVisible = !open && !footerVisible;
  const onRadar = pathname.startsWith("/radar");

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setMessages((items) => [...items, { role: "user", text: clean }]);
    setInput("");
    setBusy(true);
    try {
      const reply = await askRastro(clean);
      setMessages((items) => [...items, { role: "rastro", text: reply.text }]);
      if (soundEnabled) playRastroSound("reply");
    } catch (error) {
      console.error("Rastro no pudo responder.", error);
      setMessages((items) => [...items, { role: "rastro", text: "No pude responder ahora. Inténtalo nuevamente en un momento." }]);
      if (soundEnabled) playRastroSound("reply");
    } finally {
      setBusy(false);
    }
  };

  const actions = [
    { label: "Reportar mascota perdida", to: "/report", icon: faArrowRight },
    { label: "Cómo usar el Radar", to: "/radar", icon: faMapLocationDot },
    { label: "Verificar mi cuenta", to: "/profile", icon: faShieldHalved },
    { label: "Contacto y soporte", to: "/support", icon: faHeadset },
  ] as const;

  return createPortal(
    <>
      {open && (
        <div
          className={`fixed ${onRadar ? "bottom-5 left-5" : "bottom-5 right-5"} z-[1200] h-[min(600px,calc(100dvh-2.5rem))] w-[min(390px,calc(100vw-40px))] max-w-[calc(100vw-24px)]`}
        >
          <section
            aria-label="Chat de Rastro"
            className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0f172a]"
            style={{
              animation: openingPaw
                ? `rastro-chat-enter-${entryDirection} 1050ms cubic-bezier(0.22, 1, 0.36, 1) both`
                : undefined,
              transformOrigin: onRadar ? "bottom left" : "bottom right",
              willChange: openingPaw ? "transform, opacity, filter" : undefined,
            }}
          >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/60 px-4 py-3 dark:border-white/10">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold leading-tight text-slate-900 dark:text-white">Rastro</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                <span>Guía de PawFinds</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  En línea
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={soundEnabled ? "Silenciar sonidos" : "Activar sonidos"}
                title={soundEnabled ? "Silenciar sonidos" : "Activar sonidos"}
                onClick={() => setSoundEnabled((enabled) => !enabled)}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Icon icon={soundEnabled ? faVolumeHigh : faVolumeXmark} />
              </button>
              <button
                type="button"
                aria-label="Cerrar chat"
                onClick={() => { setOpen(false); setOpeningPaw(false); }}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Icon icon={faXmark} />
              </button>
            </div>
          </header>

          <div className={`rastro-stage relative h-[215px] w-full shrink-0 overflow-hidden ${dark ? "bg-[#0e1428]" : "bg-gradient-to-br from-[#e7e2f8] via-[#f4e9f5] to-[#fce3da]"}`}>
            <div className="rastro-stage-visual absolute inset-0">
              <div className={`rastro-stage-aura ${busy ? "rastro-stage-aura-active" : ""}`} aria-hidden="true" />
              <img
                src={dark ? "/RASTRO3.jpeg" : "/RASTRO2.jpeg"}
                onError={(event) => { event.currentTarget.src = "/RASTRO1.jpeg"; }}
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <video
                ref={lightSceneVideo}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                onError={(event) => { event.currentTarget.style.display = "none"; }}
                src="/RASTRO2.mp4"
                style={{ WebkitMaskImage: "none", maskImage: "none" }}
                className={`rastro-scene-video absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${dark ? "pointer-events-none opacity-0" : "opacity-100"}`}
              />
              <video
                ref={darkSceneVideo}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                onError={(event) => { event.currentTarget.style.display = "none"; }}
                src="/RASTRO3.mp4"
                style={{ WebkitMaskImage: "none", maskImage: "none" }}
                className={`rastro-scene-video absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${dark ? "opacity-100" : "pointer-events-none opacity-0"}`}
              />
              <video
                autoPlay
                muted
                playsInline
                preload="auto"
                src={introTheme === "dark" ? "/RASTRO_INTRO_DARK.mp4" : "/RASTRO_INTRO_LIGHT.mp4"}
                onEnded={() => setIntroPlaying(false)}
                onError={() => setIntroPlaying(false)}
                style={{ WebkitMaskImage: "none", maskImage: "none" }}
                className={`rastro-scene-video absolute inset-0 z-10 h-full w-full object-cover object-center transition-opacity duration-300 ${introPlaying && introTheme === (dark ? "dark" : "light") ? "opacity-100" : "pointer-events-none opacity-0"}`}
              />
              <div className="absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-white/90 via-transparent to-transparent dark:from-[#0f172a] dark:via-transparent" />
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            <div className="flex items-center gap-2.5 px-1 py-1">
              <RastroAvatar className="h-9 w-9" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">¡Hola! Soy Rastro</p>
                <p className="text-xs text-muted-foreground">¿En qué puedo ayudarte hoy?</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {actions.map((action) => (
                <Link
                  key={action.label}
                  to={action.to}
                  onClick={() => { setOpen(false); setOpeningPaw(false); }}
                  className="flex min-h-[58px] items-center gap-2 rounded-2xl border border-slate-200/80 bg-background px-2.5 py-2 text-left text-[11px] font-bold leading-tight transition hover:-translate-y-0.5 hover:border-violet-400/60 hover:shadow-soft dark:border-white/10"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-100 to-violet-100 text-violet-700 dark:from-rose-500/15 dark:to-violet-500/20 dark:text-violet-300">
                    <Icon icon={action.icon} />
                  </span>
                  {action.label}
                </Link>
              ))}
            </div>
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex items-end gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                {message.role === "rastro" && <RastroAvatar className="h-8 w-8 shrink-0" />}
                <div className={`max-w-[82%] rounded-2xl px-3 py-2.5 text-sm ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  {message.text}
                </div>
              </div>
            ))}
            {busy && <div role="status" className="text-xs text-muted-foreground">Rastro está pensando…</div>}
          </div>

          <form
            onSubmit={(event) => { event.preventDefault(); void send(input); }}
            className="flex shrink-0 gap-2 border-t p-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              aria-label="Mensaje para Rastro"
              placeholder="Escribe tu pregunta…"
              className="min-w-0 flex-1 rounded-2xl border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Enviar"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] text-white shadow-soft transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon icon={faArrowRight} />
            </button>
          </form>
          </section>
          {openingPaw && (
            <img
              src="/rastro-paw.png"
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-24 h-[92px] w-[92px] select-none object-contain drop-shadow-[0_10px_18px_rgba(15,23,42,0.24)] ${entryDirection === "left" ? "-left-10" : "-right-10"}`}
              style={{
                animation: `rastro-paw-enter-${entryDirection} 1050ms cubic-bezier(0.22, 1, 0.36, 1) both`,
              }}
              onAnimationEnd={() => setOpeningPaw(false)}
            />
          )}
        </div>
      )}

      <button
        type="button"
        onClick={beginChat}
        aria-label="Pregúntale a Rastro"
        title="Pregúntale a Rastro"
        aria-hidden={!launcherVisible}
        tabIndex={launcherVisible ? 0 : -1}
        className={`rastro-launcher fixed bottom-5 z-[1200] hidden h-[68px] items-center gap-2.5 rounded-full border border-white/80 bg-card px-2.5 pr-4 text-left shadow-float transition-all duration-300 ease-out hover:-translate-y-0.5 sm:flex ${onRadar ? "left-5 right-auto" : "right-5"} ${launcherVisible ? "pointer-events-auto translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-95 opacity-0"}`}
      >
        <RastroAvatar className="h-[52px] w-[52px] shrink-0" />
        <span className="relative z-10">
          <span className="block text-sm font-extrabold leading-tight">Rastro</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-mint" />En línea
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={beginChat}
        aria-label="Pregúntale a Rastro"
        title="Pregúntale a Rastro"
        aria-hidden={!launcherVisible}
        tabIndex={launcherVisible ? 0 : -1}
        className={`rastro-launcher fixed bottom-5 z-[1200] grid h-[60px] w-[60px] place-items-center rounded-full border border-white/80 bg-card p-1.5 shadow-float transition-all duration-300 ease-out hover:-translate-y-0.5 sm:hidden ${onRadar ? "left-5 right-auto" : "right-5"} ${launcherVisible ? "pointer-events-auto translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-95 opacity-0"}`}
      >
        <RastroAvatar className="h-full w-full" />
      </button>
    </>,
    document.body,
  );
}

function RastroAvatar({ className }: { className: string }) {
  const [videoFailed, setVideoFailed] = useState(false);
  return (
    <span className={`relative block overflow-hidden rounded-full bg-violet/10 ${className}`}>
      {!videoFailed && (
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/RASTRO1.jpeg"
          src="/RASTRO1.mp4"
          onError={() => setVideoFailed(true)}
          className="h-full w-full scale-[1.45] object-cover object-center"
        />
      )}
      {videoFailed && (
        <img
          src="/RASTRO1.jpeg"
          alt=""
          className="h-full w-full scale-[1.45] object-cover object-center"
        />
      )}
      <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/30" />
    </span>
  );
}
