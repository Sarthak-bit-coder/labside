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

const HUES: [number, string][] = [
  [20, "pink"], [50, "red"], [80, "orange"], [112, "yellow"], [165, "green"], [245, "blue-green"], [306, "blue"], [335, "purple"], [360, "pink"],
];

/** Plain words for a camera reading, such as "pale blue". */
export function describeColor(lab: Lab): string {
  const [L, a, b] = lab;
  const c = chroma(lab);
  if (c < 6) return L > 85 ? "nearly colorless" : L > 65 ? "pale gray" : L > 30 ? "gray" : "nearly black";
  const angle = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const hue = HUES.find(([end]) => angle <= end)![1];
  if (hue === "blue" && L < 22) return "blue-black";
  if ((hue === "orange" || hue === "red") && L < 45 && c < 45) return "brown";
  if (hue === "red" && L > 62) return "pink";
  return L < 30 ? `dark ${hue}` : L > 65 && c < 35 ? `pale ${hue}` : hue;
}
