let context: AudioContext | null = null;

/** Browsers only allow sound after a click, so call this from a button first. */
export function audio(): AudioContext | null {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null; // no sound available: text and visual updates still work
  }
}

/** Three short beeps, for timers and "change detected". */
export function beep(volume = 0.2) {
  const ctx = audio();
  if (!ctx) return;
  for (const delay of [0, 0.25, 0.5]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    osc.frequency.value = 880;
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + 0.15);
  }
}

/** Rises two octaves, 220 to 880 Hz, from start to target. Equal progress sounds like equal steps. */
export const pitchFor = (progress: number) => 220 * 4 ** progress;

export type Tone = { set(progress: number, volume: number): void; stop(): void };

export function startTone(): Tone | null {
  const ctx = audio();
  if (!ctx) return null;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  return {
    set(progress, volume) {
      osc.frequency.setTargetAtTime(pitchFor(progress), ctx.currentTime, 0.05);
      gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      osc.stop(ctx.currentTime + 0.1);
    },
  };
}
