import { describe, expect, it } from "vitest";
import { identifyColor } from "@/lib/color/identify";
import { type Rgb, rgbToLab } from "@/lib/color/lab";
import { describeColor, nearbyColor } from "@/lib/color/names";

/** A 160 by 120 picture: one color around the edge, and one or two colors in the middle. */
function picture(around: Rgb, left: Rgb, right = left) {
  const data = new Uint8ClampedArray(160 * 120 * 4);
  for (let i = 0; i < 160 * 120; i++) {
    const [x, y] = [i % 160, Math.floor(i / 160)];
    const middle = x >= 60 && x < 100 && y >= 40 && y < 80;
    data.set([...(middle ? (x < 80 ? left : right) : around), 255], i * 4);
  }
  return { data, width: 160, height: 120 };
}
const WHITE: Rgb = [240, 240, 240];

describe("color names", () => {
  // Colors and names from the public xkcd color survey (CC0).
  it.each([
    ["pure blue", [2, 3, 226], "blue"], ["sky blue", [117, 187, 253], "blue"], ["brown", [101, 55, 0], "brown"],
    ["light brown", [173, 129, 80], "brown"], ["olive green", [103, 122, 4], "green"], ["burgundy", [97, 0, 35], "dark red"],
    ["slate grey", [89, 101, 109], "gray"], ["bright orange", [255, 91, 0], "orange"], ["purple", [126, 30, 156], "purple"],
  ] as [string, Rgb, string][])("%s", (_, rgb, name) => expect(describeColor(rgbToLab(rgb))).toBe(name));

  it("says when a color is on the border between two names", () => {
    expect(nearbyColor(rgbToLab([2, 3, 226]))).toBe("purple");
    expect(nearbyColor(rgbToLab([60, 150, 70]))).toBeNull();
  });
});

describe("naming the color in a picture", () => {
  it("names one color", () => expect(identifyColor(picture(WHITE, [60, 150, 70]))).toBe("green"));
  it("does not claim to tell white from clear", () => expect(identifyColor(picture(WHITE, WHITE))).toBe("white or clear"));
  it("uses white in view to undo yellow room light", () => {
    const yellowLight: Rgb = [235, 215, 170];
    const gray: Rgb = [117, 107, 85]; // a gray card under that light
    expect(identifyColor(picture([20, 20, 20], gray))).not.toBe("gray");
    expect(identifyColor(picture(yellowLight, gray))).toBe("gray");
  });
  it("says when the square holds two colors", () =>
    expect(identifyColor(picture(WHITE, [50, 90, 190], [235, 210, 60]))).toBe("more than one color: blue and yellow"));
  it("does not guess in the dark", () => expect(identifyColor(picture([9, 9, 9], [5, 5, 8]))).toBe("too dark to tell"));
});
