// CIELAB is a color space built so that distance roughly matches how different two
// colors look to people. RGB distance does not. L is lightness (0 to 100), a runs
// green to red, b runs blue to yellow.

export type Rgb = [number, number, number];
export type Lab = [number, number, number];

const linear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

/** Standard sRGB to CIELAB conversion with the D65 white point. */
export function rgbToLab([r, g, b]: Rgb): Lab {
  const [R, G, B] = [linear(r), linear(g), linear(b)];
  const x = f((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const y = f(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const z = f((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How different two colors look. lightWeight below 1 makes brightness matter less. */
export function distance(p: Lab, q: Lab, lightWeight = 1): number {
  return Math.hypot((p[0] - q[0]) * lightWeight, p[1] - q[1], p[2] - q[2]);
}

export const chroma = ([, a, b]: Lab) => Math.hypot(a, b);
