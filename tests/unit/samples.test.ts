import { describe, expect, it } from "vitest";
import { checkGuide, placeSentence } from "@/lib/guide/checks";
import { colorTarget } from "@/lib/color/names";
import { alreadyThere } from "@/lib/color/progress";
import { loadSamples } from "@/lib/samples";

describe.each(loadSamples())("$name", ({ handout, guide }) => {
  const checked = checkGuide(handout, guide);
  it("passes every safety check", () => {
    expect(checked.steps.flatMap((s) => s.problems)).toEqual([]);
    expect(checked.leftOut).toEqual([]);
    expect(checked.steps).toHaveLength(guide.steps.length);
  });
  it("accounts for every sentence and has a safety list", () => {
    expect(checked.safety.length).toBeGreaterThan(0);
    expect(checked.notPlaced).toMatchSnapshot();
    expect(checked.safety).toMatchSnapshot();
  });
  it("has a camera target for every color change", () => {
    for (const { expectedChange: c } of checked.steps) {
      if (c) expect(alreadyThere(colorTarget(c.from)!, colorTarget(c.to)!)).toBe(false);
    }
  });
});

it("adds a not-placed sentence back in the handout's order", () => {
  const { handout, guide } = loadSamples()[0];
  const without = checkGuide(handout, { ...guide, steps: guide.steps.filter((_, i) => i !== 1) });
  const measure = "Measure 20 mL of starch solution into the small beaker.";
  expect(without.notPlaced).toContain(measure);
  const fixed = placeSentence(handout, without, measure);
  expect(fixed.steps[1].instruction).toBe(measure);
  expect(fixed.steps[1].warnings.join()).toContain("Iodine stains");
  expect(fixed.notPlaced).not.toContain(measure);
});
