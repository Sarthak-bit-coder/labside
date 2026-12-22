import type { CheckedGuide } from "./guide/checks";

export function labRecord(guide: CheckedGuide, date: Date): string {
  return [
    `Lab record: ${guide.title}`, date.toLocaleString(), "", "Safety", ...guide.safety.map((s) => `- ${s}`), "", "Steps",
    ...guide.steps.flatMap((s, i) => [
      `${i + 1}. ${s.instruction}`,
      ...(s.instruction === s.source ? [] : [`   Handout: ${s.source}`]),
      ...(s.problems.length ? [`   Check this step: ${s.problems.join(" ")}`] : []),
      `   Notes: ${s.note.trim() || "none"}`,
    ]),
    "", "Made with LabSide. The teacher's handout is the official procedure.",
  ].join("\r\n");
}
