import { expect, it } from "vitest";
import { safeSuggestions } from "@/lib/guide/barriers";

const barrier = (suggestions: string[]) => ({ type: "measuring" as const, reason: "", suggestions });

it("keeps access suggestions and drops ones that change the lab", () => {
  expect(safeSuggestions(barrier(["Ask a partner to read it aloud.", "Use vinegar instead.", "Use a larger label and add 10 mL.", "Skip this step with a partner."])))
    .toEqual(["Ask a partner to read it aloud."]);
});
it("uses a written fallback when nothing safe is left", () => {
  expect(safeSuggestions(barrier(["Use less solution."]))).toEqual(["Ask a partner to read the measurement aloud, or use a talking tool."]);
});
