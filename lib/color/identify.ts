import { distance, type Lab, rgbToLab } from "./lab";
import { describeColor, nearbyColor } from "./names";
import { correctLight, usableWhite } from "./progress";
import { brightest, centerColor, centerParts, type Pixels } from "./sample";

const DIFFERENT = 25; // two parts of the square further apart than this count as two colors

// A camera cannot tell clear water in front of white paper from white paper.
const name = (lab: Lab) => describeColor(lab).replace("nearly colorless", "white or clear");

/** Names the color in the middle of the picture by measuring it. There is no AI in this. */
export function identifyColor(picture: Pixels): string {
  const center = centerColor(picture);
  const bright = brightest(picture);
  if (Math.max(...bright, ...center) < 50) return "too dark to tell";

  const white = usableWhite(bright, center);
  const parts = centerParts(picture).map((part) => rgbToLab(correctLight(part, white)));
  for (const one of parts)
    for (const other of parts)
      if (distance(one, other) > DIFFERENT && name(one) !== name(other)) return `more than one color: ${name(one)} and ${name(other)}`;

  const lab = rgbToLab(correctLight(center, white));
  const nearby = nearbyColor(lab);
  return nearby ? `${name(lab)}, close to ${nearby}` : name(lab);
}
