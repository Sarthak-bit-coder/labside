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

// A stand-in for the model: it calls every sentence an action.
const sentenceIn = (prompt: string) => JSON.parse(prompt.slice(prompt.lastIndexOf("Sentence: ") + 10)) as string;
const say = (kind: string, steps: string[] = [], hard: string[] = []) => JSON.stringify({ kind, steps, hard });
const good: Ask = async () => say("action", [], ["measuring"]);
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
    expect(guide.steps[3].barriers.map((b) => b.type)).toEqual(["color", "measuring"]);
    expect(guide.safety).toContain("Put on your goggles.");
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("retries bad JSON once, then marks the original sentence", async () => {
    const attempts: number[] = [];
    const guide = await run(async (p, attempt) => {
      if (!sentenceIn(p).startsWith("Wash")) return good(p, attempt);
      attempts.push(attempt);
      return '{"kind": ';
    });
    expect(attempts).toEqual([0, 1]);
    expect(guide.steps.map((s) => s.problems)).toEqual([[], [], [], [], [], [AI_FAILED]]);
    const second = await run(async (p, attempt) => (attempt ? good(p, 1) : ""));
    expect(second.steps.every((s) => s.problems.length === 0)).toBe(true);
  });

  it("never asks about more text than the model can hold", async () => {
    const long = `Stir ${"very ".repeat(1200)}slowly.`;
    const asked: number[] = [];
    const guide = await run(async (p, a) => {
      asked.push(p.length);
      return good(p, a);
    }, `Long Lab\n${long}\nStir slowly.`);
    expect(Math.max(...asked)).toBeLessThan(5000);
    expect(guide.steps.map((s) => s.problems)).toEqual([[AI_FAILED], []]);
  });

  it("keeps what it has read if the AI stops for good, and marks the rest", async () => {
    let asked = 0;
    const guide = await run(async (p, a) => {
      if (++asked === 4) throw new Error("device lost");
      return good(p, a);
    });
    expect(asked).toBe(4);
    expect(guide.steps.map((s) => s.problems)).toEqual([[], [], [], [AI_FAILED], [AI_FAILED], [AI_FAILED]]);
    expect(guide.steps[3].instruction).toBe("Add 5 drops of dye until the water turns blue.");
  });

  it("keeps the title and materials out of the steps, but never a first step", async () => {
    const guide = await run(good, "Fade Lab\nMaterials: dye, small beaker\n1. Add 5 drops of dye.");
    expect(guide.materials).toEqual(["dye", "small beaker"]);
    expect(guide.steps.map((s) => s.instruction)).toEqual(["Add 5 drops of dye."]);
    expect((await run(good, "Mix the dye\nStir the water")).steps).toHaveLength(2);
  });

  it("keeps an instruction the model called information, and lists other sentences it left out", async () => {
    const guide = await run(async () => say("information"),
      "Fade Lab\n1. Measure 20 mL of water.\n2. The dye spreads slowly.\n3. Next, add 5 drops of dye.");
    expect(guide.steps.map((s) => s.instruction)).toEqual(["Measure 20 mL of water.", "Next, add 5 drops of dye."]);
    expect(guide.notPlaced).toEqual(["The dye spreads slowly."]);
  });

  it("uses the teacher's wording for a whole sentence, and catches a changed amount in a split one", async () => {
    const split = "Measure 20 mL of water, then stir it.";
    const splitInto = (steps: string[]) => run(async () => say("action", steps), `Fade Lab\n1. ${split}`);
    expect((await splitInto(["Measure 200 mL"])).steps.map((s) => s.instruction)).toEqual([split]);
    expect((await splitInto(["Measure 20 mL of water", "then stir it."])).steps).toHaveLength(2);
    const wrong = (await splitInto(["Measure 200 mL of water", "then stir it."])).steps;
    expect(wrong.map((s) => s.instruction)).toEqual([split]);
    expect(wrong[0].problems).not.toEqual([]);
  });

  it("uses every original sentence when the model finds no steps, and reports a crash", async () => {
    const empty = await run(async () => say("information"), "Fade Lab\nThe dye spreads slowly.");
    expect(empty.steps.map((s) => s.instruction)).toContain("The dye spreads slowly.");
    expect(empty.steps.every((s) => s.problems.includes(AI_FAILED))).toBe(true);
    await expect(run(async () => { throw new Error("device lost"); })).rejects.toThrow("device lost");
  });
});
