import { colorWord } from "@/lib/color/names";

// "Describe what I see": plain checks before and after the small vision model.

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** Is the picture good enough to describe? Runs before the AI, so it never guesses from a bad picture. */
export function stillProblem({ data, width, height }: Pixels): string | null {
  const gray = new Float32Array(width * height);
  let total = 0;
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    total += gray[i];
  }
  if (total / gray.length < 35) return "The picture is too dark to describe. Add light, then try again.";

  // A sharp picture has strong edges somewhere. Compare each pixel with its four neighbours,
  // then look at the strongest 1%, because plain liquid and a white card have no edges at all.
  const edges: number[] = [];
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      edges.push(Math.abs(4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width]));
    }
  const sorted = Float32Array.from(edges).sort(); // smallest first; much faster than sorting a plain array
  // shortcut: 12 was picked with drawn pictures, so adjust it after trying a real camera.
  return sorted[Math.floor(sorted.length * 0.99)] < 12 ? "The picture is too blurry to describe. Hold the device still, or move it back a little, then try again." : null;
}

/** Short, because the small model lost track of a longer question. It is not told which change is expected. */
export const DESCRIBE_PROMPT = "Can you describe this image?";

// Verbs are matched in every form ("add", "adds", "added", "adding"). Losing a good sentence is fine;
// passing on an instruction is not. "Turned blue" and "mixture" are descriptions, so they stay.
const ACTIONS = "add|pour|heat|stir+|swirl|shak|stop+|wait|mix|continu|keep|remov|try|avoid|drink|tast|touch|smell|finish|complet";
const NOT_A_DESCRIPTION = new RegExp(
  `\\b(?:${ACTIONS})(?:e|s|es|ed|ing)?\\b|\\bturn(?:ing)? (?:it )?(?:on|off|up|down)\\b|\\b(?:should|must|needs?|you can|make sure|careful\\w*|safe|safely|unsafe|ready|done|success\\w*)\\b`,
  "i",
);

// In a real test, the model called yellow, green and brown liquid "blue". Color names only come from
// the measurement, so a sentence that names any color is dropped.
const namesColor = (s: string) => colorWord(s) !== null || /\b(?:gr[ae]y|black|gold\w*|tan|beige|teal|cyan|colou?r\w*)\b/i.test(s);

/** Keeps at most two sentences, and drops any that give advice, name a color or say the step is finished. */
export function cleanDescription(text: string): string | null {
  const whole = text.replace(/\s+/g, " ").trim();
  const sentences = whole.match(/[^.!?]+[.!?]/g) ?? [whole];
  return sentences.map((s) => s.trim()).filter((s) => !NOT_A_DESCRIPTION.test(s) && !namesColor(s)).slice(0, 2).join(" ") || null;
}
