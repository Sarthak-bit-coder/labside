import { findChange, mentionsColor } from "@/lib/color/names";
import type { Barrier, ExpectedChange, Guide } from "./schema";
import { keyWords, measures, normalize, sameOrder, splitSentences, timerSeconds } from "./text";

// The safety net. AI output is only a suggestion; this plain code compares it with the
// handout. When anything doesn't match, the student sees the teacher's own sentence.

export type CheckedStep = {
  instruction: string;
  /** The full handout sentence(s) this step came from. */
  source: string;
  timerSeconds: number | null;
  expectedChange: ExpectedChange | null;
  barriers: Barrier[];
  /** Warnings to show with this step, word for word. */
  warnings: string[];
  /** Why this step needs a second look. Empty means every check passed. */
  problems: string[];
  /** The student's own note. Kept here so it stays with its step if steps are added. */
  note: string;
};

export type CheckedGuide = {
  title: string;
  materials: string[];
  safety: string[];
  steps: CheckedStep[];
  notPlaced: string[];
  /** Things the AI wrote that are not in the handout and were left out. */
  leftOut: string[];
};

export const AI_FAILED = "The AI could not read this part, so this is the original sentence.";

const SAFETY_WORDS =
  /\b(caution|warnings?|danger(ous)?|goggles|gloves|aprons?|flammable|corrosive|toxic|hot|fume hood|acids?|acidic|bases?|harmful|swallow\w*|stain\w*|burn\w*|irritat\w*|irritants?|poison\w*|sharp|broken glass|do not (taste|eat|drink|touch|inhale)|never (taste|eat|drink|touch|inhale)|knife|blade|scalpel|slippery)\b/i;

export const isSafetySentence = (sentence: string) => SAFETY_WORDS.test(sentence);

const missingFrom = (words: Set<string>, pool: Set<string>) => [...words].filter((w) => !pool.has(w));

export function checkGuide(handout: string, guide: Guide): CheckedGuide {
  const sentences = splitSentences(handout);
  const joined = sentences.join(" ");
  const starts: number[] = [];
  let length = 0;
  for (const s of sentences) {
    starts.push(length);
    length += s.length + 1;
  }

  /** Which sentences a quote covers, searching forward so repeated sentences work. */
  function locate(quote: string, after: number): number[] {
    const q = normalize(quote);
    if (!q) return [];
    let at = joined.indexOf(q, starts[after] ?? 0);
    if (at < 0) at = joined.indexOf(q);
    if (at < 0) return [];
    const end = at + q.length;
    return sentences.flatMap((s, i) => (starts[i] < end && starts[i] + s.length > at ? [i] : []));
  }

  const used = new Set<number>();
  const leftOut: string[] = [];

  // Group neighbouring steps that came from the same sentence: they pass or fail together.
  type Group = { ids: number[]; steps: Guide["steps"]; moved: boolean };
  const groups: Group[] = [];
  let furthest = 0;
  for (const step of guide.steps) {
    const ids = locate(step.sourceQuote, furthest);
    if (ids.length === 0) {
      leftOut.push(step.instruction);
      continue;
    }
    const overlapping = groups.find((g) => g.ids.some((id) => ids.includes(id)));
    const moved = ids[0] < furthest;
    if (overlapping) {
      overlapping.ids = [...new Set([...overlapping.ids, ...ids])].sort((a, b) => a - b);
      overlapping.steps.push(step);
      overlapping.moved ||= moved;
    } else {
      groups.push({ ids, steps: [step], moved });
    }
    ids.forEach((id) => used.add(id));
    furthest = Math.max(furthest, ids[0]);
  }
  groups.sort((a, b) => a.ids[0] - b.ids[0]); // the handout's order always wins

  const handoutWords = keyWords(handout);
  const steps = groups.flatMap(({ ids, steps: group, moved }): CheckedStep[] => {
    const source = ids.map((i) => sentences[i]).join(" ");
    const sourceMeasures = measures(source);
    const said = keyWords(group.map((s) => s.instruction).join(" "));
    const problems: string[] = [];

    if (moved) problems.push("The AI put this step in a different order. It is back in the handout's order.");
    if (group.some((s) => measures(s.instruction).some((m) => !sourceMeasures.includes(m))))
      problems.push("A number or unit did not match the handout.");
    if (group.some((s) => !sameOrder(s.instruction, source)))
      problems.push("The AI added words or changed their order.");
    const saidMeasures = group.flatMap((s) => measures(s.instruction));
    if (missingFrom(keyWords(source), said).length || sourceMeasures.some((m) => !saidMeasures.includes(m)))
      problems.push("Part of the handout's sentence was missing.");

    const changeOf = (s: Guide["steps"][number]) => {
      const change = s.expectedChange;
      if (!change) return null;
      // Color Watch tracks the end color, so that word must really be in the handout.
      if ((change.kind !== "color" && change.kind !== "cloudiness") || mentionsColor(source, change.to)) return change;
      problems.push("The color change was not in the handout's sentence, so it was removed.");
      return null;
    };
    const changes = group.map(changeOf);
    const base = () => ({ source, warnings: [], problems, note: "" });

    if (problems.length) {
      return [{
        ...base(),
        instruction: source,
        timerSeconds: timerSeconds(source),
        expectedChange: changes.find(Boolean) ?? null,
        barriers: group.flatMap((s) => s.barriers),
      }];
    }
    return group.map((s, i) => ({
      ...base(),
      instruction: normalize(s.instruction),
      timerSeconds: timerSeconds(s.instruction),
      expectedChange: changes[i],
      barriers: s.barriers,
    }));
  });

  // Safety list: what plain code finds, plus anything the AI found that is really there.
  const safetyIds = new Set(sentences.flatMap((s, i) => (isSafetySentence(s) ? [i] : [])));
  for (const w of guide.safetyWarnings) {
    const ids = locate(w.sourceQuote, 0);
    if (ids.length === 0) leftOut.push(w.sourceQuote);
    ids.forEach((id) => safetyIds.add(id));
  }
  const safety = [...safetyIds].sort((a, b) => a - b).map((i) => sentences[i]);
  for (const warning of safety) {
    // A warning that is itself a step belongs there. Otherwise its place is unclear: show it everywhere.
    const own = steps.filter((s) => s.source.includes(warning));
    for (const step of own.length ? own : steps) step.warnings.push(warning);
  }

  const materials = guide.materials.filter((m) => {
    const real = missingFrom(keyWords(m), handoutWords).length === 0 && measures(m).every((x) => measures(handout).includes(x));
    if (!real) leftOut.push(m);
    return real;
  });
  const title = joined.includes(normalize(guide.title)) && guide.title.trim() ? normalize(guide.title) : (sentences[0] ?? "Untitled lab");

  // Headings, the title and the materials list are accounted for without being steps.
  const known = keyWords([title, ...materials, "materials procedure"].join(" "));
  const knownMeasures = measures([title, ...materials].join(" "));
  const notPlaced = sentences.filter(
    (s, i) =>
      !used.has(i) &&
      !safetyIds.has(i) &&
      (missingFrom(keyWords(s), known).length > 0 || measures(s).some((m) => !knownMeasures.includes(m))),
  );

  return { title, materials, safety, steps, notPlaced, leftOut };
}

/** Turns a "not placed" sentence into a step, at its own place in the handout's order. */
export function placeSentence(handout: string, guide: CheckedGuide, sentence: string): CheckedGuide {
  const sentences = splitSentences(handout);
  const order = (text: string) => sentences.findIndex((s) => text.startsWith(s));
  const at = guide.steps.findIndex((s) => order(s.source) > order(sentence));
  const step: CheckedStep = {
    instruction: sentence, source: sentence, timerSeconds: timerSeconds(sentence), expectedChange: findChange(sentence), barriers: [],
    // Warnings with no step of their own show on every step, so this one needs them too.
    warnings: guide.safety.filter((w) => guide.steps.every((s) => s.warnings.includes(w))), problems: [], note: "",
  };
  const index = at < 0 ? guide.steps.length : at;
  return { ...guide, steps: guide.steps.toSpliced(index, 0, step), notPlaced: guide.notPlaced.filter((s) => s !== sentence) };
}

/** Used when there is no AI answer: every handout sentence becomes its own step. */
export function guideFromHandout(handout: string, reason = AI_FAILED): CheckedGuide {
  const steps = splitSentences(handout).map((s) => ({
    instruction: s, sourceQuote: s, timerSeconds: null, expectedChange: findChange(s), barriers: [],
  }));
  const checked = checkGuide(handout, { title: "", materials: [], safetyWarnings: [], steps });
  for (const step of checked.steps) step.problems = [reason];
  return checked;
}
