import { describe, expect, it } from "vitest";
import { cleanDescription, describePrompt, stillProblem } from "@/lib/ai/describe";

const W = 160, H = 120;
/** A drawn beaker on a white card: a colored box with a dark outline. */
function beaker(light = 1) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const inside = x > 50 && x < 110 && y > 40 && y < 100;
      const edge = inside && (x < 53 || x > 107 || y > 97);
      const color = edge ? [18, 38, 58] : inside ? [225, 232, 230] : [244, 246, 245];
      data.set([...color.map((c) => c * light), 255], (y * W + x) * 4);
    }
  return { data, width: W, height: H };
}
function blur(p: ReturnType<typeof beaker>, size: number) {
  const data = new Uint8ClampedArray(p.data.length);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let c = 0; c < 4; c++) {
        let sum = 0, n = 0;
        for (let dy = -size; dy <= size; dy++)
          for (let dx = -size; dx <= size; dx++) {
            const [i, j] = [x + dx, y + dy];
            if (i >= 0 && i < W && j >= 0 && j < H) { sum += p.data[(j * W + i) * 4 + c]; n++; }
          }
        data[(y * W + x) * 4 + c] = sum / n;
      }
  return { ...p, data };
}

describe("describe what I see", () => {
  it("accepts a sharp picture of nearly clear liquid, and refuses dark or blurry ones", () => {
    expect(stillProblem(beaker())).toBeNull();
    expect(stillProblem(beaker(0.1))).toMatch(/too dark/);
    expect(stillProblem(blur(blur(beaker(), 5), 5))).toMatch(/too blurry/);
  });
  it("never tells the model which color is expected", () => {
    expect(describePrompt("color")).not.toMatch(/blue|colorless|clear/i);
  });
  it("keeps two sentences and drops advice and claims that the step is finished", () => {
    expect(cleanDescription("A beaker holds blue liquid. It is on a table. There is a hand.")).toBe("A beaker holds blue liquid. It is on a table.");
    expect(cleanDescription("The liquid is pale blue. You should add more drops. The reaction is complete. It is safe to drink.")).toBe("The liquid is pale blue.");
    expect(cleanDescription("Stop adding drops.")).toBeNull();
    for (const advice of ["Keep adding drops.", "Remove it from the light.", "Stirring helps.", "Stopped adding.", "Turn off the heat.", "Turn it down.", "Continue pouring.", "Shake the cup.", "Be careful.", "Make sure it is clear.", "The step is completed.", "Try again.", "Tasting is fine."])
      expect(cleanDescription(advice), advice).toBeNull();
    for (const real of ["The liquid turned blue.", "The mixture is pale yellow.", "A clear liquid is in a beaker on a white card."])
      expect(cleanDescription(real)).toBe(real);
    expect(cleanDescription("A blue liquid")).toBe("A blue liquid");
    expect(cleanDescription("")).toBeNull();
  });
});
