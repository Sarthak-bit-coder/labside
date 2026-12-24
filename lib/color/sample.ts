import type { Rgb } from "./lab";

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

const average = (pixels: Rgb[]): Rgb =>
  [0, 1, 2].map((i) => pixels.reduce((sum, p) => sum + p[i], 0) / (pixels.length || 1)) as Rgb;

function read({ data, width, height }: Pixels, keep: (x: number, y: number) => boolean): Rgb[] {
  const found: Rgb[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (keep(x / width, y / height)) {
        const i = (y * width + x) * 4;
        found.push([data[i], data[i + 1], data[i + 2]]);
      }
  return found;
}

/** Average color of the square in the middle of the picture. */
export const centerColor = (p: Pixels): Rgb => average(read(p, (x, y) => Math.abs(x - 0.5) < 0.08 && Math.abs(y - 0.5) < 0.1));

/** The same square cut into quarters, to notice when it holds more than one color. */
export const centerParts = (p: Pixels): Rgb[] =>
  [[0, 0], [0, 1], [1, 0], [1, 1]].map(([right, low]) =>
    average(read(p, (x, y) => Math.abs(x - 0.5) < 0.08 && Math.abs(y - 0.5) < 0.1 && Number(x >= 0.5) === right && Number(y >= 0.5) === low)));

/** The brightest part of the picture outside the square: a white card, if there is one. */
export function brightest(p: Pixels): Rgb {
  const outside = read(p, (x, y) => Math.abs(x - 0.5) >= 0.12 || Math.abs(y - 0.5) >= 0.15)
    .sort((a, b) => b[0] + b[1] + b[2] - (a[0] + a[1] + a[2]));
  // Skip the top 2%, which is usually glare.
  return average(outside.slice(Math.floor(outside.length * 0.02), Math.ceil(outside.length * 0.1)));
}
