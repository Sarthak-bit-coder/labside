import { MLCEngine } from "@mlc-ai/web-llm";
import type { CheckedGuide } from "@/lib/guide/checks";
import { ANSWER_SCHEMA, guideOnDevice } from "./device";
import type { GpuKind } from "./support";

// Runs the text model away from the page, so buttons and screen readers never freeze.
// The page stops everything, and frees the graphics memory, by ending this worker.

export type TextRequest = { handout: string; kind: GpuKind };
export type TextMessage =
  | { type: "loading"; percent: number }
  | { type: "reading"; done: number; total: number }
  | { type: "guide"; guide: CheckedGuide }
  | { type: "failed"; while: "loading" | "reading"; reason: string };

const post = (message: TextMessage) => self.postMessage(message);

async function load(kind: GpuKind) {
  const engine = new MLCEngine({ initProgressCallback: (p) => post({ type: "loading", percent: Math.round(p.progress * 100) }) });
  await engine.reload(`Qwen2.5-1.5B-Instruct-q4${kind}_1-MLC`);
  return engine;
}

async function answer(engine: MLCEngine, prompt: string, attempt: number) {
  const reply = await engine.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object", schema: ANSWER_SCHEMA },
    max_tokens: 900,
    temperature: attempt ? 0.4 : 0, // the same question at 0 would only repeat the same mistake
  });
  const [choice] = reply.choices;
  // An answer that ran out of room is cut off, so treat it as broken JSON.
  return choice.finish_reason === "stop" ? (choice.message.content ?? "") : "";
}

// Windows resets a slow graphics chip when one piece of work takes too long. In a real test that happened
// in the middle of a handout, so start the AI again (it is already downloaded) and ask the same question.
const RESTARTS = 3;

self.onmessage = async ({ data }: MessageEvent<TextRequest>) => {
  let stage: "loading" | "reading" = "loading";
  try {
    let engine = await load(data.kind);
    stage = "reading";
    let restarts = 0;
    const ask = async (prompt: string, attempt: number): Promise<string> => {
      try {
        return await answer(engine, prompt, attempt);
      } catch (error) {
        if (restarts++ >= RESTARTS) throw error;
        await new Promise((done) => setTimeout(done, 8000)); // the graphics chip needs a moment to come back
        engine = await load(data.kind);
        return ask(prompt, attempt);
      }
    };
    post({ type: "guide", guide: await guideOnDevice(data.handout, ask, (done, total) => post({ type: "reading", done, total })) });
  } catch (error) {
    post({ type: "failed", while: stage, reason: String(error) });
  }
};
