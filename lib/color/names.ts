import type { ExpectedChange } from "@/lib/guide/schema";
import { chroma, type Lab, type Rgb, rgbToLab } from "./lab";

// The only place numeric colors come from. The AI supplies words, never numbers.
const COLORS: Record<string, Rgb> = {
  pink: [240, 150, 180],
  colorless: [238, 240, 238],
  blue: [50, 90, 190],
  "blue-black": [27, 35, 72],
  yellow: [235, 210, 60],
  orange: [235, 140, 40],
  red: [200, 40, 45],
  green: [60, 150, 70],
  purple: [115, 60, 150],
  brown: [115, 75, 45],
  "cloudy white": [215, 218, 215],
};

const SAME_AS: Record<string, string> = {
  clear: "colorless", colourless: "colorless", "color disappears": "colorless", transparent: "colorless",
  "blue black": "blue-black", "dark blue": "blue-black",
  violet: "purple", magenta: "pink", cloudy: "cloudy white", milky: "cloudy white", white: "cloudy white",
};

// Longest first, so "blue-black" is found before "blue".
const WORDS = [...Object.keys(COLORS), ...Object.keys(SAME_AS)].sort((a, b) => b.length - a.length);

/** Finds the color a phrase like "faint pink" means, or null if we have no target for it. */
export function colorWord(phrase: string): string | null {
  const text = phrase.toLowerCase();
  const word = WORDS.find((w) => new RegExp(`\\b${w}\\b`).test(text));
  return word ? (SAME_AS[word] ?? word) : null;
}

export function colorTarget(phrase: string): Lab | null {
  const word = colorWord(phrase);
  return word ? rgbToLab(COLORS[word]) : null;
}

/** Does this sentence really mention that color? */
export function mentionsColor(sentence: string, phrase: string): boolean {
  const wanted = colorWord(phrase);
  const text = sentence.toLowerCase();
  return wanted !== null && WORDS.some((w) => (SAME_AS[w] ?? w) === wanted && new RegExp(`\\b${w}\\b`).test(text));
}

const ANY = `(${WORDS.filter((w) => w !== "color disappears").join("|")})`;
const FEW = "(?:(?!on |off |up |down )[a-z]+ ){0,2}?"; // up to two words between, as in "turns a pale pink"
const FADES = new RegExp(`\\b${ANY} colou?r disappears`);
const FROM_TO = new RegExp(`\\bfrom ${FEW}${ANY} to ${FEW}${ANY}\\b`);
const TURNS = new RegExp(`(?:\\b${ANY} ${FEW})?\\b(?:turns?|becomes?|changes to|change to) ${FEW}${ANY}\\b`);

/** Finds a color change in the handout's own words, without AI, such as "until the juice turns pink". */
export function findChange(sentence: string): ExpectedChange | null {
  const text = sentence.toLowerCase().replace(/\s+/g, " ");
  const found = FADES.exec(text) ?? FROM_TO.exec(text) ?? TURNS.exec(text);
  if (!found || /\b(?:not|never|without)\b|n['’]t\b/.test(text.slice(0, found.index + found[0].length))) return null;
  const change = { from: found[1] ?? "the starting color", to: found[2] ?? "colorless" };
  return mentionsColor(sentence, change.to) ? { ...change, kind: colorWord(change.to) === "cloudy white" ? "cloudiness" : "color" } : null;
}

// Each hue ends at this angle on the CIELAB color wheel.
const HUES: [number, string][] = [
  [20, "pink"], [47, "red"], [80, "orange"], [112, "yellow"], [165, "green"], [222, "blue-green"], [308, "blue"], [335, "purple"], [360, "pink"],
];

/** Plain words for a camera reading, such as "pale blue". Tuned against names people chose in the xkcd color survey. */
export function describeColor(lab: Lab): string {
  const [L, a, b] = lab;
  const c = chroma(lab);
  if (c < (L > 80 ? 6 : 10)) return L > 88 ? "nearly colorless" : L > 65 ? "pale gray" : L > 25 ? "gray" : "nearly black";
  const angle = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  let hue = HUES.find(([end]) => angle <= end)![1];
  // Dark colors get different names from bright ones: dark orange is brown, and dark greenish yellow is olive green.
  if (hue === "yellow" && angle > 103 && L < 75) hue = "green";
  if (hue === "pink" && angle <= 20 && L < 45) hue = "red";
  if ((hue === "orange" || hue === "yellow") && L < 63 && c < 66) return "brown";
  if (hue === "red" && L < 45 && c < 45 && angle > 20) return "brown";
  if (hue === "red" && L > 62) return "pink";
  if (hue === "blue" && L < 22 && c < 45) return "blue-black";
  return L < 30 && c < 100 ? `dark ${hue}` : L > 65 && c < 35 ? `pale ${hue}` : hue;
}

/** A second name when the color sits on the border between two, such as blue and purple. */
export function nearbyColor([L, a, b]: Lab): string | null {
  const here = describeColor([L, a, b]);
  for (const degrees of [-6, 6]) {
    const turn = (degrees * Math.PI) / 180;
    const name = describeColor([L, a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)]);
    if (name !== here) return name;
  }
  return null;
}
