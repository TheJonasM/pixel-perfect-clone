import { COMMUNITY_PREFS_EVENT, getCommunityPrefs, type CommunityPrefs } from "@/lib/communityPrefs";
import type { ReactionType } from "@/types/community";

interface Note {
  from: number;
  /** Frequency the note glides to. */
  to?: number;
  at: number;
  length: number;
  volume: number;
  wave?: OscillatorType;
  /** Seconds to reach full volume. */
  attack?: number;
}

const SOUNDS: Record<ReactionType, Note[]> = {
  // Warm rising pop.
  love: [{ from: 320, to: 660, at: 0, length: 0.22, volume: 0.16 }],
  // Playful double bloop.
  paw: [
    { from: 440, to: 220, at: 0, length: 0.11, volume: 0.18 },
    { from: 560, to: 300, at: 0.13, length: 0.13, volume: 0.18 },
  ],
  // Bright, cheerful treat jingle.
  joy: [
    { from: 1047, at: 0, length: 0.16, volume: 0.09, wave: "triangle" },
    { from: 1319, at: 0.07, length: 0.16, volume: 0.085, wave: "triangle" },
    { from: 1568, at: 0.14, length: 0.18, volume: 0.08, wave: "triangle" },
    { from: 2093, at: 0.22, length: 0.42, volume: 0.07 },
    { from: 3136, at: 0.26, length: 0.3, volume: 0.022 },
  ],
  // Warm, slow-blooming harmony.
  care: [
    { from: 220, at: 0, length: 0.75, volume: 0.09, wave: "triangle", attack: 0.09 },
    { from: 349, at: 0.03, length: 0.7, volume: 0.075, attack: 0.1 },
    { from: 440, at: 0.1, length: 0.65, volume: 0.06, attack: 0.1 },
    { from: 523, at: 0.18, length: 0.6, volume: 0.045, attack: 0.12 },
  ],
};

let context: AudioContext | null = null;
/** Cached preference, refreshed live by the preferences event. */
let enabled: boolean | null = null;

if (typeof window !== "undefined") {
  window.addEventListener(COMMUNITY_PREFS_EVENT, (event) => {
    enabled = (event as CustomEvent<CommunityPrefs>).detail.reactionSounds;
  });
  window.addEventListener("storage", () => {
    enabled = null;
  });
}

/** Short synthesized chime; sound is on unless the user turned it off. */
export function playReactionSound(type: ReactionType) {
  try {
    enabled ??= getCommunityPrefs().reactionSounds;
    if (!enabled) return;
    context ??= new AudioContext();
    const audio = context;
    if (audio.state === "suspended") {
      audio.resume().catch((error: unknown) => console.error("No se pudo activar el audio.", error));
    }
    for (const note of SOUNDS[type]) {
      const start = audio.currentTime + note.at;
      const end = start + note.length;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = note.wave ?? "sine";
      oscillator.frequency.setValueAtTime(note.from, start);
      if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(note.volume, start + (note.attack ?? 0.015));
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(end);
    }
  } catch (error) {
    console.error("No se pudo reproducir el sonido.", error);
  }
}
