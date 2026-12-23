"use client";
import { useEffect, useRef, useState } from "react";
import { cleanDescription, describePrompt, stillProblem } from "@/lib/ai/describe";
import { type GpuKind, gpuKind } from "@/lib/ai/support";
import type { VisionMessage, VisionRequest } from "@/lib/ai/vision.worker";

type Props = {
  /** The camera, or the drawn beaker on the test page. */
  source: () => HTMLVideoElement | HTMLCanvasElement | null;
  /** The color name measured by plain code, shown beside the AI's words. */
  measured: string;
  kind: string;
};

/** One still picture, no bigger than the model uses. It stays in memory only until the answer comes. */
function takeStill(source: HTMLVideoElement | HTMLCanvasElement): ImageData | null {
  const [w, h] = source instanceof HTMLVideoElement ? [source.videoWidth, source.videoHeight] : [source.width, source.height];
  if (!w || !h) return null;
  const scale = Math.min(1, 512 / Math.max(w, h));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(w * scale), height: Math.round(h * scale) });
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

export function Describe({ source, measured, kind }: Props) {
  const [gpu, setGpu] = useState<GpuKind | null | undefined>(undefined); // undefined while checking
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<{ text: string; measured: string } | null>(null);
  const worker = useRef<Worker | null>(null);
  useEffect(() => void gpuKind().then(setGpu), []);
  useEffect(() => () => worker.current?.terminate(), []);

  function finish(message: string) {
    setBusy(false);
    setStatus(message);
  }
  function fail(message: string) {
    worker.current?.terminate();
    worker.current = null;
    finish(message);
  }
  function describe() {
    if (!gpu) return;
    setAnswer(null);
    const from = source();
    const picture = from && takeStill(from);
    if (!picture) return setStatus("The camera has no picture yet. Try again in a moment.");
    const problem = stillProblem(picture);
    if (problem) return setStatus(problem);

    setBusy(true);
    setStatus("Getting the AI ready.");
    worker.current ??= new Worker(new URL("../../lib/ai/vision.worker.ts", import.meta.url), { type: "module" });
    worker.current.onerror = () => fail("The AI could not start in this browser. Ask a partner to describe the color.");
    worker.current.onmessage = ({ data }: MessageEvent<VisionMessage>) => {
      if (data.type === "loading") setStatus(`Getting the AI ready. ${Math.floor(data.percent / 25) * 25} percent.`);
      else if (data.type === "looking") setStatus("Looking at the picture.");
      else if (data.type === "text") {
        const text = cleanDescription(data.text);
        if (text) setAnswer({ text, measured });
        finish(text ? "" : "The AI gave no useful description. Try again, or ask a partner.");
      } else {
        console.error(data.reason);
        fail("The AI could not describe the picture. Your network may block the download, or this device may not have enough memory. Ask a partner to describe the color.");
      }
    };
    worker.current.postMessage({ picture, prompt: describePrompt(kind), kind: gpu } satisfies VisionRequest);
  }

  if (gpu === undefined) return null;
  if (gpu === null) return <p><strong>Describe what I see:</strong> Not available on this device.</p>;
  return (
    <div>
      {/* One button for both jobs, so keyboard focus is never lost when the AI starts or stops. */}
      <button type="button" className="button secondary" aria-describedby="describe-size" onClick={() => (busy ? fail("Cancelled.") : describe())}>
        {busy ? "Cancel description" : "Describe what I see"}
      </button>
      <p id="describe-size">Optional AI. The first use downloads about {gpu === "f16" ? 220 : 300} MB. The picture stays on this device.</p>
      <div role="status">
        {status && <p>{status}</p>}
        {answer && (
          <>
            <p><strong>AI description: may be wrong. Check with a partner or teacher for anything that matters.</strong></p>
            <p>{answer.text}</p>
            <p>Color measured by LabSide, without AI: {answer.measured}</p>
          </>
        )}
      </div>
    </div>
  );
}
