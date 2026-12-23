import { z } from "zod";

// The shape every AI mode must produce. Matching this shape does NOT make a guide
// safe to use: checks.ts compares it with the handout afterwards.

export const ExpectedChange = z.object({
  from: z.string(),
  to: z.string(),
  kind: z.enum(["color", "cloudiness", "solid", "bubbles"]),
});

export const Barrier = z.object({
  type: z.enum(["color", "reading", "measuring", "handling", "timing", "other"]),
  reason: z.string(),
  suggestions: z.array(z.string()),
});

export const Guide = z.object({
  title: z.string(),
  materials: z.array(z.string()),
  safetyWarnings: z.array(z.object({ sourceQuote: z.string() })),
  steps: z.array(
    z.object({
      instruction: z.string().min(1),
      sourceQuote: z.string().min(1),
      // Only a hint: checks.ts reads the time from the handout, so a bad value here must not spoil the guide.
      timerSeconds: z.number().nullable().catch(null),
      expectedChange: ExpectedChange.nullable(),
      barriers: z.array(Barrier),
    }),
  ),
});

export type Guide = z.infer<typeof Guide>;
export type ExpectedChange = z.infer<typeof ExpectedChange>;
export type Barrier = z.infer<typeof Barrier>;
