import { describe, expect, it } from "vitest";
import { findChange } from "@/lib/color/names";

describe("finding a color change without AI", () => {
  it.each([
    ["Swirl until the blue-black color disappears, and record the drops.", "blue-black", "colorless"],
    ["Stir until the purple juice turns pink.", "purple", "pink"],
    ["Add 5 drops of iodine solution and swirl until the mixture turns blue-black.", "the starting color", "blue-black"],
    ["The liquid changes from pale yellow to dark blue.", "yellow", "dark blue"],
    ["Wait until it becomes a faint pink.", "the starting color", "pink"],
  ])("%s", (sentence, from, to) => expect(findChange(sentence)).toEqual({ from, to, kind: "color" }));

  it("notices cloudiness", () => expect(findChange("Heat until the water turns cloudy.")?.kind).toBe("cloudiness"));

  it.each(["Stop if the liquid does not turn blue.", "Add the blue solution.", "Turn on the red lamp.", "Record the color of each cup.", "It should never become brown."])(
    "finds nothing in: %s", (sentence) => expect(findChange(sentence)).toBeNull());
});
