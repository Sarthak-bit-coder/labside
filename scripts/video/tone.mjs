// Rebuilds the Color Watch sound for shot 5 as submission/video/raw/tone.wav.
// A browser cannot record its own sound this way, so the tone is made again from the
// percentages logged while filming and the app's own formula and volumes (lib/audio.ts).
// It is the same length as shot-5.webm's timeline, so both start at second 0.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { pitchFor } from "../../lib/audio.ts";

const RATE = 48_000;
const TONE_VOLUME = 0.16; // (40 / 100) * 0.4 in ColorWatch.tsx, with its starting volume of 40
const BEEP_VOLUME = 0.2; //  (40 / 100) * 0.5 in ColorWatch.tsx
const SMOOTHING = 0.05; // seconds, as in setTargetAtTime(..., 0.05)
const BEEPS = [0, 0.25, 0.5]; // seconds, as in beep()
const BEEP_LENGTH = 0.15;

/** readings: [{ at, percent, detected }], in seconds of footage. Returns samples from -1 to 1. */
export function makeTone(readings, seconds) {
  const samples = new Float32Array(Math.round(seconds * RATE));
  const first = readings[0].at;
  const detectedAt = readings.find((r) => r.detected)?.at;
  const step = 1 - Math.exp(-1 / (RATE * SMOOTHING));
  let pitch = 440; // a new oscillator starts here, then glides
  let volume = 0;
  let turn = 0;
  let next = 0;
  let target = pitchFor(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / RATE;
    while (next < readings.length && readings[next].at <= t) target = pitchFor(readings[next++].percent / 100);
    if (t < first) continue;
    pitch += (target - pitch) * step;
    volume += (TONE_VOLUME - volume) * step;
    turn += pitch / RATE;
    samples[i] = volume * Math.sin(2 * Math.PI * turn);
    const sinceDetected = t - detectedAt;
    if (BEEPS.some((delay) => sinceDetected >= delay && sinceDetected < delay + BEEP_LENGTH)) {
      samples[i] += BEEP_VOLUME * Math.sin(2 * Math.PI * 880 * sinceDetected);
    }
  }
  return samples;
}

/** Wraps samples as a 16-bit mono WAV file. */
export function wav(samples) {
  const file = Buffer.alloc(44 + samples.length * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + samples.length * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20); // plain samples
  file.writeUInt16LE(1, 22); // mono
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => file.writeInt16LE(Math.round(s * 32767), 44 + i * 2));
  return file;
}

/** Makes tone.wav from the newest log. assemble.mjs calls this too, so the sound always fits the footage. */
export function saveWatchTone() {
  const raw = "submission/video/raw";
  const readings = JSON.parse(readFileSync(`${raw}/watch-progress.json`, "utf8"));
  const { end } = JSON.parse(readFileSync(`${raw}/shot-5.json`, "utf8"));
  if (!readings.some((r) => r.detected)) throw new Error('The log never reached "Change detected". Film shot 5 again.');
  writeFileSync(`${raw}/tone.wav`, wav(makeTone(readings, end)));
  console.log(`tone.wav: ${end.toFixed(1)} seconds`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) saveWatchTone();
