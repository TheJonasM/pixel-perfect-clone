import type { ReactionType } from "@/types/community";

const MUTE_KEY = "pawfinds:v1:community-muted";

interface Note {
  from: number;
  /** Frequency the note glides to. */
  to?: number;
  at: number;
  length: number;
  volume: number;
  wave?: OscillatorType;
}

const SOUNDS: Record<ReactionType, Note[]> = {
  // Warm rising pop.
  love: [{ from: 320, to: 660, at: 0, length: 0.22, volume: 0.16 }],
  // Playful double bloop.
  paw: [
    { from: 440, to: 220, at: 0, length: 0.11, volume: 0.18 },
    { from: 560, to: 300, at: 0.13, length: 0.13, volume: 0.18 },
  ],
  // Crystal sparkle.
  joy: [
    { from: 1047, at: 0, length: 0.28, volume: 0.06 },
    { from: 1319, at: 0.06, length: 0.28, volume: 0.055 },
    { from: 1568, at: 0.12, length: 0.3, volume: 0.05 },
    { from: 2093, at: 0.18, length: 0.4, volume: 0.04 },
  ],
  // Comforting warm chord.
  support: [
    { from: 262, at: 0, length: 0.55, volume: 0.11, wave: "triangle" },
    { from: 330, at: 0.04, length: 0.5, volume: 0.07 },
    { from: 392, at: 0.08, length: 0.5, volume: 0.06 },
  ],
};

let context: AudioContext | null = null;

export function isCommunityMuted() {
  return typeof window !== "undefined" && window.localStorage.getItem(MUTE_KEY) === "1";
}

export function setCommunityMuted(muted: boolean) {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch (error) {
    console.error("No se pudo guardar la preferencia de sonido.", error);
  }
}

/** Short synthesized chime; sound is on unless the user muted it. */
export function playReactionSound(type: ReactionType) {
  try {
    if (isCommunityMuted()) return;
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
      gain.gain.exponentialRampToValueAtTime(note.volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(end);
    }
  } catch (error) {
    console.error("No se pudo reproducir el sonido.", error);
  }
}
