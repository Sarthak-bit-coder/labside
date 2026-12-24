import { describe, expect, it } from "vitest";
import { cleanDescription, DESCRIBE_PROMPT, stillProblem } from "@/lib/ai/describe";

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
    expect(DESCRIBE_PROMPT).not.toMatch(/blue|colorless|clear/i);
  });
  it("keeps two sentences and drops advice and claims that the step is finished", () => {
    expect(cleanDescription("A beaker holds liquid. It is on a table. There is a hand.")).toBe("A beaker holds liquid. It is on a table.");
    expect(cleanDescription("The beaker is half full. You should add more drops. The reaction is complete.")).toBe("The beaker is half full.");
    for (const advice of ["Keep adding drops.", "Remove it from the light.", "Stirring helps.", "Stopped adding.", "Turn off the heat.", "Turn it down.", "Continue pouring.", "Shake the cup.", "Be careful.", "Make sure it is level.", "The step is completed.", "Try again.", "Tasting is fine."])
      expect(cleanDescription(advice), advice).toBeNull();
    expect(cleanDescription("A beaker is on a card")).toBe("A beaker is on a card");
    expect(cleanDescription("")).toBeNull();
  });
  it("never passes on a color, because the real model called yellow, green and brown liquid blue", () => {
    for (const color of ["The liquid is blue.", "The background is grey.", "A clear liquid.", "It has a golden color.", "The square is in a pink color."])
      expect(cleanDescription(color), color).toBeNull();
    expect(cleanDescription("The liquid is blue. It is in a glass beaker.")).toBe("It is in a glass beaker.");
  });
});
