import { expect, it } from "vitest";
import { brightest, centerColor } from "@/lib/color/sample";

it("reads the middle and the white card separately", () => {
  const width = 160, height = 120;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const middle = Math.abs(x / width - 0.5) < 0.11 && Math.abs(y / height - 0.5) < 0.14;
      const color = middle ? [40, 80, 185] : x < 50 ? [230, 228, 220] : [90, 90, 90];
      data.set([...color, 255], (y * width + x) * 4);
    }
  expect(centerColor({ data, width, height }).map(Math.round)).toEqual([40, 80, 185]);
  expect(brightest({ data, width, height }).map(Math.round)).toEqual([230, 228, 220]);
});
