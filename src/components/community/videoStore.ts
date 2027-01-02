import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { VideoUpload } from "@/services/communityService";
import type { CaptionCue, CommunityVideo } from "@/types/community";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/* ---------- Modal layers ---------- */

const layers: symbol[] = [];

/** Registers an open modal and tells whether it is the one on top, so only that one takes keys. */
export function useModalLayer() {
  const id = useRef(Symbol("layer"));
  useEffect(() => {
    const layer = id.current;
    layers.push(layer);
    emit();
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      emit();
    };
  }, []);
  return useCallback(() => layers.at(-1) === id.current, []);
}

export const useModalCount = () => useSyncExternalStore(subscribe, () => layers.length, () => 0);

/* ---------- In-app mini player ---------- */

export interface MiniVideo {
  video: CommunityVideo;
  label: string;
  startAt: number;
}

let mini: MiniVideo | null = null;

export function setMiniVideo(next: MiniVideo | null) {
  mini = next;
  emit();
}

export const useMiniVideo = () => useSyncExternalStore(subscribe, () => mini, () => null);

/* ---------- Playback helpers ---------- */

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const formatTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export const activeCue = (captions: CaptionCue[], time: number) =>
  captions.find((cue) => time >= cue.start && time < cue.end)?.text;

/** Starts playback, falling back to muted when the browser blocks sound. */
export function playSafely(video: HTMLVideoElement) {
  video.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "AbortError") return;
    video.muted = true;
    video.play().catch((reason: unknown) => console.warn("El navegador no permitió reproducir el video.", reason));
  });
}

/** Only one community video plays at a time. */
export function pauseOtherVideos(current: HTMLVideoElement) {
  document.querySelectorAll<HTMLVideoElement>("video[data-pf-video]").forEach((video) => {
    if (video !== current) video.pause();
  });
}

/* ---------- Uploads ---------- */

const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/** Keeps the file in memory behind an object URL and extracts its duration and a poster. */
export function readVideo(file: File): Promise<VideoUpload> {
  if (!file.type.startsWith("video/")) return Promise.reject(new Error("Elige un archivo de video."));
  if (file.size > MAX_VIDEO_BYTES) return Promise.reject(new Error("El video debe pesar menos de 100 MB."));

  const mediaUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "auto";
    const finish = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight, 1));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const context = canvas.getContext("2d");
      context?.drawImage(video, 0, 0, canvas.width, canvas.height);
      resolve({
        mediaUrl,
        thumbnailUrl: context && canvas.width ? canvas.toDataURL("image/jpeg", 0.7) : "",
        durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : 0,
      });
    };
    video.onloadeddata = () => {
      video.onseeked = finish;
      video.currentTime = Math.min(0.1, video.duration || 0);
    };
    video.onerror = () => {
      URL.revokeObjectURL(mediaUrl);
      reject(new Error("Este navegador no puede reproducir ese video."));
    };
    video.src = mediaUrl;
  });
}
