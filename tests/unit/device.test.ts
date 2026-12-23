import { describe, expect, it } from "vitest";
import { type Ask, guideOnDevice } from "@/lib/ai/device";
import { AI_FAILED } from "@/lib/guide/checks";

const handout = `Fade Lab
1. Put on your goggles.
2. Measure 20 mL of water.
3. Wait 2 minutes.
4. Add 5 drops of dye until the water turns blue.
5. Pour the water down the sink.
6. Wash your hands.`;

// A stand-in for the model: it turns every numbered sentence except the title into a step.
const answer = (prompt: string) => ({
  steps: [...prompt.matchAll(/^(\d+): (".*")$/gm)].filter((m) => m[1] !== "1").map((m) => ({
    sentence: Number(m[1]), instruction: JSON.parse(m[2]) as string,
    expectedChange: m[2].includes("blue") ? { from: "colorless", to: "blue", kind: "color" } : null, hard: ["measuring"],
  })),
  materials: [], safety: [] as number[],
});
const good: Ask = async (p) => JSON.stringify(answer(p));
const run = (ask: Ask, text = handout) => guideOnDevice(text, ask, () => {});

describe("on-device guide", () => {
  it("joins the parts in order and keeps every check clean", async () => {
    const seen: number[] = [];
    const guide = await guideOnDevice(handout, good, (done) => seen.push(done));
    expect(guide.steps.map((s) => s.instruction)).toEqual(handout.split("\n").slice(1).map((l) => l.slice(3)));
    expect(guide.steps.every((s) => s.problems.length === 0)).toBe(true);
    expect(guide.title).toBe("Fade Lab");
    expect(guide.steps[2].timerSeconds).toBe(120);
    expect(guide.steps[3].expectedChange?.to).toBe("blue");
    expect(guide.safety).toContain("Put on your goggles.");
    expect(seen).toEqual([0, 5, 7]);
  });

  it("retries bad JSON once, then uses the marked original sentences for that part only", async () => {
    const attempts: number[] = [];
    const guide = await run(async (p, attempt) => {
      if (!p.includes("6: ")) return good(p, attempt);
      attempts.push(attempt);
      return '{"steps": [';
    });
    expect(attempts).toEqual([0, 1]);
    expect(guide.steps.slice(-2).map((s) => s.problems)).toEqual([[AI_FAILED], [AI_FAILED]]);
    expect(guide.steps[0].problems).toEqual([]);
    const second = await run(async (p, attempt) => (attempt ? good(p, 1) : ""));
    expect(second.steps.every((s) => s.problems.length === 0)).toBe(true);
  });

  it("never asks about more text than the model can hold", async () => {
    const long = (letters: number) => `Stir ${"very ".repeat(letters / 5)}slowly.`;
    const asked: number[] = [];
    const guide = await run(async (p, a) => {
      asked.push(p.length);
      return good(p, a);
    }, ["Long Lab", long(2000), long(2000), long(6000)].join("\n"));
    expect(Math.max(...asked)).toBeLessThan(5000);
    expect(guide.steps.map((s) => s.problems)).toEqual([[], [], [AI_FAILED]]);
  });

  it("does not trust sentence numbers it never sent", async () => {
    const guide = await run(async (p) => JSON.stringify({ ...answer(p), safety: [99] }));
    expect(guide.steps.every((s) => s.problems.includes(AI_FAILED))).toBe(true);
  });

  it("catches a changed amount, and lists a step the model skipped", async () => {
    const guide = await run(async (p) => {
      const a = answer(p);
      a.steps = a.steps.filter((s) => !s.instruction.startsWith("Wait")).map((s) => ({ ...s, instruction: s.instruction.replace("20 mL", "200 mL") }));
      return JSON.stringify(a);
    });
    const measure = guide.steps.find((s) => s.source.startsWith("Measure"))!;
    expect(measure.instruction).toBe("Measure 20 mL of water.");
    expect(measure.problems).not.toEqual([]);
    expect(guide.notPlaced).toContain("Wait 2 minutes.");
  });

  it("uses every original sentence when the model finds no steps, and reports a crash", async () => {
    const empty = await run(async () => JSON.stringify({ steps: [], materials: [], safety: [] }));
    expect(empty.steps.map((s) => s.instruction)).toContain("Measure 20 mL of water.");
    expect(empty.steps.every((s) => s.problems.includes(AI_FAILED))).toBe(true);
    await expect(run(async () => { throw new Error("device lost"); })).rejects.toThrow("device lost");
  });
});
