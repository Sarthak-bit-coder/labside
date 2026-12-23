import { AutoModelForImageTextToText, AutoProcessor, RawImage, type Tensor } from "@huggingface/transformers";
import type { GpuKind } from "./support";

// Runs the vision model away from the page. Loaded only after the first press of "Describe what I see".

const MODEL = "HuggingFaceTB/SmolVLM-256M-Instruct";
const REVISION = "d039ab0d4b9311b617e8ffec1d06c8464364aeb3"; // this exact version, so the model can't change under us

export type VisionRequest = { picture: ImageData; prompt: string; kind: GpuKind };
export type VisionMessage = { type: "loading"; percent: number } | { type: "looking" } | { type: "text"; text: string } | { type: "failed"; reason: string };

const post = (message: VisionMessage) => self.postMessage(message);

async function load(kind: GpuKind) {
  const model = await AutoModelForImageTextToText.from_pretrained(MODEL, {
    revision: REVISION,
    device: "webgpu",
    dtype: kind === "f16" ? "q4f16" : "q4",
    progress_callback: (p) => {
      if (p.status === "progress_total") post({ type: "loading", percent: Math.round(p.progress) });
    },
  });
  return { model, processor: await AutoProcessor.from_pretrained(MODEL, { revision: REVISION }) };
}
let loaded: ReturnType<typeof load> | undefined;

self.onmessage = async ({ data }: MessageEvent<VisionRequest>) => {
  try {
    const { model, processor } = await (loaded ??= load(data.kind));
    post({ type: "looking" });
    const chat = [{ role: "user", content: [{ type: "image" }, { type: "text", text: data.prompt }] }];
    const text = processor.apply_chat_template(chat as never, { add_generation_prompt: true }) as string;
    const picture = new RawImage(data.picture.data, data.picture.width, data.picture.height, 4).rgb();
    // One whole picture. Splitting it into tiles is far slower and is meant for reading documents.
    const inputs = await processor(text, [picture], { do_image_splitting: false });
    const output = (await model.generate({ ...inputs, max_new_tokens: 80, do_sample: false, repetition_penalty: 1.1 })) as Tensor;
    const [answer] = processor.batch_decode(output.slice(null, [inputs.input_ids.dims.at(-1)!, null]), { skip_special_tokens: true });
    post({ type: "text", text: answer });
  } catch (error) {
    loaded = undefined;
    post({ type: "failed", reason: String(error) });
  }
};
