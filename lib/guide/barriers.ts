import type { Prefs } from "@/lib/prefs";
import type { CheckedGuide } from "./checks";
import type { Barrier } from "./schema";

// Access suggestions may only be about tools, labels, time, seating or a partner.
// Anything the AI wrote that could change the lab itself is thrown away here.
const ACCESS = /\b(label\w*|partner|timer|time|seat\w*|talking|tactile|raised|notch\w*|large print|braille|contrast|white card|light\w*|tray|clamp|grip|aloud|color watch|magnif\w*)\b/i;
const CHANGES_LAB = /\d|\b(instead|replace|substitut\w*|skip|add|heat|boil|cool|dilut\w*|mix|pour|less|fewer|more|amount|temperature|chemical|solution|remove|combine)\b/i;

const FALLBACK: Record<Barrier["type"], string> = {
  color: "Use Color Watch, or ask a partner to describe the color aloud.",
  reading: "Use large print or raised labels.",
  measuring: "Ask a partner to read the measurement aloud, or use a talking tool.",
  handling: "Use a clamp or tray to hold things steady.",
  timing: "Use a timer with sound.",
  other: "Ask a partner to help with this step.",
};

export function safeSuggestions(barrier: Barrier): string[] {
  const good = barrier.suggestions.filter((s) => ACCESS.test(s) && !CHANGES_LAB.test(s));
  return good.length ? good : [FALLBACK[barrier.type]];
}

export type StepBarrier = { step: number; instruction: string; reason: string; suggestions: string[] };

/** Barriers that match what the student said helps. Measuring and handling always show. */
export function barriersFor(guide: CheckedGuide, prefs: Prefs): StepBarrier[] {
  const wanted: Record<Barrier["type"], boolean> = {
    color: prefs.words || prefs.sound,
    reading: prefs.textSize > 100 || prefs.readAloud,
    timing: prefs.extraTime,
    measuring: true,
    handling: true,
    other: true,
  };
  return guide.steps.flatMap((s, i) =>
    s.barriers.filter((b) => wanted[b.type]).map((b) => ({
      step: i + 1, instruction: s.instruction, reason: b.reason, suggestions: safeSuggestions(b),
    })),
  );
}

export function teacherNote(guide: CheckedGuide, barriers: StepBarrier[]): string {
  return [
    `Lab: ${guide.title}`, "",
    "I would like to do this lab independently. These steps may be hard for me to do as written. Could we talk about the changes below before the lab?", "",
    ...barriers.flatMap((b) => [
      `Step ${b.step}: ${b.instruction}`,
      `  Why it may be hard: ${b.reason}`,
      ...b.suggestions.map((s) => `  Could help: ${s}`),
      "",
    ]),
    "These are requests about tools, labels, time, seating or a partner. I will not change the lab unless you approve.",
  ].join("\n");
}
