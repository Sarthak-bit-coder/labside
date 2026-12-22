// Plain text helpers the safety checks are built from.

/** Makes text comparable: one kind of quote mark, single spaces. Words never change. */
export function normalize(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

const LIST_MARKER = /^\s*(?:step\s+\d+\s*[:.)]|\d{1,2}[.)]|[a-z][.)]|[-*\u2022])\s+/i;
const ABBREVIATION = /\b(?:e\.g|i\.e|approx|Dr|Mr|Mrs|Ms|Fig|No|vs)\.$/i;

/** Splits a handout into sentences, dropping list markers like "1." */
export function splitSentences(handout: string): string[] {
  // Pasted text often wraps mid-sentence. Glue a line on when it clearly continues.
  const blocks: string[] = [];
  let mayContinue = false;
  for (const line of handout.split(/\r?\n/)) {
    const text = line.trim();
    if (!text) {
      mayContinue = false;
    } else if (mayContinue && !LIST_MARKER.test(line) && /^[a-z0-9(]/.test(text)) {
      blocks[blocks.length - 1] += " " + text;
    } else {
      blocks.push(text.replace(LIST_MARKER, ""));
    }
    if (text) mayContinue = !/[.!?:]$/.test(text);
  }

  const sentences: string[] = [];
  for (const block of blocks) {
    let glue = false;
    for (const part of normalize(block).split(/(?<=[.!?]["')]?)\s+(?=["'(]?[A-Z0-9])/)) {
      if (glue) sentences[sentences.length - 1] += " " + part;
      else sentences.push(part);
      glue = ABBREVIATION.test(part);
    }
  }
  return sentences.filter((s) => /[a-z0-9]/i.test(s));
}

const SMALL_WORDS = new Set(
  "a an the of and or then with in into to for on at it its is are be you your this that them they as by from".split(" "),
);

/** The words and numbers that carry meaning, in order, without endings so "swirl" matches "swirling". */
export function keyWordList(text: string): string[] {
  // "cup A" is a label, not the word "a", so it has to survive the small-word filter.
  const labeled = normalize(text).replace(/(?<=[a-z,] )A\b/g, "labela");
  const words = labeled.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|\d+(?:[.,/]\d+)*/g) ?? [];
  return words.filter((w) => !SMALL_WORDS.has(w)).map((w) => (w.length > 4 ? w.replace(/(?:ing|ed|es|s|e)$/, "") : w));
}

export const keyWords = (text: string) => new Set(keyWordList(text));

/**
 * Are all of these words in the source, in the same order? Order matters:
 * "add acid to water" and "add water to acid" use the same words.
 */
export function sameOrder(text: string, source: string): boolean {
  const words = keyWordList(text);
  let i = 0;
  for (const w of keyWordList(source)) if (w === words[i]) i++;
  return i === words.length;
}

const UNITS: Record<string, string> = {
  minutes: "min", minute: "min", mins: "min", min: "min",
  seconds: "s", second: "s", secs: "s", sec: "s", s: "s",
  hours: "h", hour: "h", hrs: "h", hr: "h", h: "h",
  milliliters: "ml", milliliter: "ml", ml: "ml", liters: "l", liter: "l", l: "l",
  grams: "g", gram: "g", g: "g", mg: "mg", kg: "kg",
  centimeters: "cm", centimeter: "cm", cm: "cm", millimeters: "mm", millimeter: "mm", mm: "mm", m: "m",
  "\u00b0c": "\u00b0c", "\u00b0f": "\u00b0f", "%": "%", drops: "drop", drop: "drop",
};
const UNIT_PATTERN = Object.keys(UNITS).sort((a, b) => b.length - a.length).join("|");
const MEASURE = new RegExp(`(\\d+(?:[.,/]\\d+)*|[\u00bc\u00bd\u00be])(?:[\\s-]*(${UNIT_PATTERN})(?![a-z]))?`, "gi");

/** Every number with its unit, such as "20ml". A number that lost its unit won't match. */
export function measures(text: string): string[] {
  return [...normalize(text).matchAll(MEASURE)].map((m) => m[1] + (m[2] ? UNITS[m[2].toLowerCase()] : ""));
}

/** The first waiting time in a sentence, in seconds. Read by code, never taken from the AI. */
export function timerSeconds(text: string): number | null {
  const m = /(\d+(?:\.\d+)?)[\s-]*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/i.exec(text);
  if (!m) return null;
  const unit = m[2][0].toLowerCase();
  return Math.round(Number(m[1]) * (unit === "h" ? 3600 : unit === "m" ? 60 : 1)) || null;
}
