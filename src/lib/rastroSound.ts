let audioContext: AudioContext | null = null;

export function playRastroSound(kind: "open" | "reply"): void {
  if (typeof window === "undefined" || !window.AudioContext) return;

  audioContext ??= new window.AudioContext();
  const context = audioContext;
  const playTone = () => {
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const duration = kind === "open" ? 0.15 : 0.12;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(kind === "open" ? 660 : 880, now);
    oscillator.frequency.exponentialRampToValueAtTime(kind === "open" ? 880 : 660, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  };

  if (context.state === "running") {
    playTone();
  } else {
    void context.resume().then(playTone).catch((error: unknown) => {
      console.warn("No se pudo reproducir el sonido de Rastro.", error);
    });
  }
}
