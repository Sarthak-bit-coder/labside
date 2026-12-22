import { chroma, distance, type Lab, type Rgb, rgbToLab } from "./lab";

export type WatchStatus = "waiting" | "changing" | "almost there" | "change detected";

const ALMOST = 0.65;
const DETECTED = 0.85;
const HOLD_MS = 1000;
const SMOOTHING_MS = 300;

/** Colored targets care less about brightness, because room light changes it so much. */
const lightWeight = (target: Lab) => (chroma(target) > 20 ? 0.5 : 1);

/** 0 at the starting color, 1 at the target. Moving away from the target stays at 0. */
export function progress(start: Lab, now: Lab, target: Lab): number {
  const w = lightWeight(target);
  const whole = distance(start, target, w);
  return whole === 0 ? 1 : Math.min(1, Math.max(0, 1 - distance(now, target, w) / whole));
}

/** Too close to tell apart: the camera could not notice this change. */
export const alreadyThere = (start: Lab, target: Lab) => distance(start, target, lightWeight(target)) < 15;

/**
 * Undoes tinted or dim light using something white in view, such as a card behind the beaker.
 * With no usable white (too dark, or the same color as the liquid) the reading is unchanged.
 */
export function correctLight(color: Rgb, white: Rgb | null): Rgb {
  if (!white || Math.min(...white) < 90) return color;
  return color.map((v, i) => Math.min(255, (v * 240) / white[i])) as Rgb;
}

export const usableWhite = (white: Rgb, liquid: Rgb): Rgb | null =>
  Math.min(...white) >= 90 && chroma(rgbToLab(white)) < 25 && distance(rgbToLab(white), rgbToLab(liquid)) > 12 ? white : null;

export type Tracker = { smoothed: Lab; heldSince: number | null; time: number; progress: number; status: WatchStatus };

export const startTracking = (start: Lab, time: number): Tracker => ({
  smoothed: start, heldSince: null, time, progress: 0, status: "waiting",
});

/** One camera frame. Smoothing plus a one-second hold stops a flash of light counting as the change. */
export function track(prev: Tracker, start: Lab, reading: Lab, target: Lab, time: number): Tracker {
  const k = 1 - Math.exp(-(time - prev.time) / SMOOTHING_MS);
  const smoothed = prev.smoothed.map((v, i) => v + (reading[i] - v) * k) as Lab;
  const p = progress(start, smoothed, target);
  const heldSince = p >= DETECTED ? (prev.heldSince ?? time) : null;
  const status: WatchStatus =
    heldSince !== null && time - heldSince >= HOLD_MS ? "change detected" : p >= ALMOST ? "almost there" : p >= 0.1 ? "changing" : "waiting";
  return { smoothed, heldSince, time, progress: p, status };
}
