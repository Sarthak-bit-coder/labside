import { describe, expect, it } from "vitest";
import { chatbotPrompt, readReply } from "@/lib/ai/chatbot";
import { checkGuide } from "@/lib/guide/checks";
import { loadSamples } from "@/lib/samples";

const { handout, guide } = loadSamples()[0];
const problem = (reply: string, text = handout) => {
  const r = readReply(text, reply);
  return "problem" in r ? r.problem : null;
};

describe("chatbot mode", () => {
  it("puts the whole handout and the schema in the prompt", () => {
    const prompt = chatbotPrompt(handout);
    expect(prompt).toContain(handout.trim());
    for (const field of ["safetyWarnings", "sourceQuote", "expectedChange", "barriers"]) expect(prompt).toContain(`"${field}"`);
  });

  it("reads a reply with a greeting and a code block, and runs the same checks", () => {
    const reply = `Sure! Here it is:\n\`\`\`json\n${JSON.stringify(guide, null, 2)}\n\`\`\`\nGood luck!`;
    expect(readReply(handout, reply)).toEqual({ guide: checkGuide(handout, guide) });
  });

  it("does not trust a reply that changes an amount", () => {
    const bad = structuredClone(guide);
    bad.steps[1].instruction = "Measure 200 mL of starch solution into the small beaker.";
    const r = readReply(handout, JSON.stringify(bad));
    if ("problem" in r) throw new Error(r.problem);
    expect(r.guide.steps[1].instruction).toBe("Measure 20 mL of starch solution into the small beaker.");
    expect(r.guide.steps[1].problems).not.toEqual([]);
  });

  it("drops a step that the handout never had", () => {
    const bad = structuredClone(guide);
    bad.steps.push({ ...bad.steps[0], instruction: "Add bleach.", sourceQuote: "Add bleach." });
    const r = readReply(handout, JSON.stringify(bad));
    if ("problem" in r) throw new Error(r.problem);
    expect(r.guide.steps.some((s) => s.instruction.includes("bleach"))).toBe(false);
    expect(r.guide.leftOut).toContain("Add bleach.");
  });

  it("does not lose a good guide over a bad timer value", () => {
    for (const timerSeconds of [0, 1.5, "90", undefined]) {
      const odd = { ...guide, steps: guide.steps.map((s) => ({ ...s, timerSeconds })) };
      expect(readReply(handout, JSON.stringify(odd))).toEqual({ guide: checkGuide(handout, guide) });
    }
  });

  it("explains each kind of unusable reply", () => {
    expect(problem("")).toMatch(/no guide/);
    expect(problem("I can't help with that.")).toMatch(/no guide/);
    expect(problem("} oops {")).toMatch(/no guide/);
    expect(problem(JSON.stringify(guide).slice(0, 400) + "}")).toMatch(/cut off/);
    expect(problem(JSON.stringify({ ...guide, steps: undefined }))).toMatch(/steps/);
    expect(problem(JSON.stringify(guide), "Fill the cup with sand.")).toMatch(/None of the steps/);
  });
});
