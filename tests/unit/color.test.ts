import { describe, expect, it } from "vitest";
import { type Lab, rgbToLab } from "@/lib/color/lab";
import { colorTarget, colorWord, describeColor } from "@/lib/color/names";
import { alreadyThere, correctLight, progress, startTracking, track, usableWhite } from "@/lib/color/progress";

describe("CIELAB", () => {
  it.each([
    [[255, 255, 255], [100, 0, 0]],
    [[0, 0, 0], [0, 0, 0]],
    [[255, 0, 0], [53.24, 80.09, 67.2]],
    [[0, 0, 255], [32.3, 79.19, -107.86]],
  ] as [Lab, Lab][])("matches the published value for rgb %j", (rgb, lab) => {
    rgbToLab(rgb).forEach((v, i) => expect(Math.abs(v - lab[i])).toBeLessThan(0.1));
  });
});

describe("color words", () => {
  it.each([
    ["faint pink", "pink"], ["clear", "colorless"], ["blue-black", "blue-black"], ["deep violet", "purple"], ["cloudy", "cloudy white"],
  ])("%s means %s", (phrase, word) => expect(colorWord(phrase)).toBe(word));

  it("has no target for a word it does not know", () => {
    expect(colorTarget("sparkly")).toBeNull();
    expect(colorTarget("reddish")).toBeNull();
  });

  it.each(["pink", "blue", "blue-black", "yellow", "orange", "red", "green", "purple", "brown"])("names %s correctly", (w) =>
    expect(describeColor(colorTarget(w)!)).toBe(w));
  it("names clear liquid", () => expect(describeColor(colorTarget("colorless")!)).toBe("nearly colorless"));
});

describe("tracking a change", () => {
  const start = colorTarget("blue-black")!;
  const target = colorTarget("colorless")!;
  const run = (readings: (t: number) => Lab, ms: number) => {
    let t = startTracking(start, 0);
    for (let time = 33; time <= ms; time += 33) t = track(t, start, readings(time), target, time);
    return t;
  };

  it("goes from 0 to 1", () => {
    expect(progress(start, start, target)).toBe(0);
    expect(progress(start, target, target)).toBe(1);
  });
  it("stays at 0 when the color moves the wrong way", () => expect(progress(start, [0, 20, -60], target)).toBe(0));
  it("detects a change that holds", () => expect(run(() => target, 3000).status).toBe("change detected"));
  it("ignores a short flash of light", () =>
    expect(run((t) => (t > 1000 && t < 1300 ? [100, 0, 0] : start), 2500).status).toBe("waiting"));
  it("copes with a noisy camera", () => {
    const noisy = (t: number): Lab => [target[0] + Math.sin(t) * 5, target[1] + Math.cos(t * 3) * 5, target[2]];
    expect(run(noisy, 3000).status).toBe("change detected");
  });
  it("knows when there is nothing to watch for", () => {
    expect(alreadyThere(target, target)).toBe(true);
    expect(alreadyThere(start, target)).toBe(false);
  });
  it("uses a white card to undo dim yellow light, and ignores a bad reference", () => {
    expect(correctLight([150, 140, 110], [150, 140, 110])).toEqual([240, 240, 240]);
    expect(usableWhite([40, 40, 40], [10, 10, 60])).toBeNull();
    expect(usableWhite([200, 200, 200], [201, 200, 199])).toBeNull();
  });
});
