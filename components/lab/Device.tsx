"use client";
import { useEffect, useRef, useState } from "react";
import { gpuKind } from "@/lib/ai/support";
import type { TextMessage, TextRequest } from "@/lib/ai/text.worker";
import type { CheckedGuide } from "@/lib/guide/checks";
import styles from "./lab.module.css";

type Props = {
  handout: string;
  /** Asks before replacing a lab that has notes. Asked before the long wait, not after it. */
  mayStart: () => boolean;
  onGuide: (guide: CheckedGuide) => void;
  onChatbot: () => void;
  onSkip: () => void;
  onBack: () => void;
};

export function Device({ handout, mayStart, onGuide, onChatbot, onSkip, onBack }: Props) {
  const [work, setWork] = useState<{ text: string; percent: number } | null>(null);
  const [problem, setProblem] = useState("");
  const [said, setSaid] = useState("");
  const worker = useRef<Worker | null>(null);
  const status = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);

  // Ending the worker cancels the download or the reading, and frees the graphics memory.
  function end() {
    worker.current?.terminate();
    worker.current = null;
    setWork(null);
    setSaid("");
  }
  useEffect(() => () => worker.current?.terminate(), []);

  // Screen readers hear every quarter, not every percent.
  const step = work ? `${work.text} ${Math.floor(work.percent / 25) * 25} percent.` : "";
  useEffect(() => {
    if (step) setSaid(step);
  }, [step]);

  // The Start button disappears while working and comes back afterwards, so focus follows.
  const working = Boolean(work);
  const wasWorking = useRef(false);
  useEffect(() => {
    if (working) status.current?.focus();
    else if (wasWorking.current) startButton.current?.focus();
    wasWorking.current = working;
  }, [working]);

  function fail(message: string) {
    end();
    setProblem(message);
  }
  async function start() {
    if (!mayStart()) return;
    setProblem("");
    setWork({ text: "Getting the AI ready.", percent: 0 });
    const next = new Worker(new URL("../../lib/ai/text.worker.ts", import.meta.url), { type: "module" });
    worker.current = next;
    next.onerror = () => fail("The AI could not start in this browser.");
    next.onmessage = ({ data }: MessageEvent<TextMessage>) => {
      if (data.type === "loading") setWork({ text: "Getting the AI ready.", percent: data.percent });
      else if (data.type === "reading") setWork({ text: "Reading your handout.", percent: Math.round((data.done / data.total) * 100) });
      else if (data.type === "guide") {
        end();
        onGuide(data.guide);
      } else {
        console.error(data.reason);
        fail(data.while === "loading" ? "The AI could not be loaded. Your network may block the download, or this device may not have enough memory." : "The AI stopped while reading. This device may not have enough memory.");
      }
    };
    const kind = await gpuKind();
    if (worker.current !== next) return; // cancelled while checking
    if (!kind) return fail("This browser cannot run AI on your device.");
    next.postMessage({ handout, kind } satisfies TextRequest);
  }

  return (
    <>
      <h1 tabIndex={-1}>Make the guide on this device</h1>
      {!work && (
        <>
          <p>The first time, your browser downloads about 880 MB and keeps it for next time. Use Wi-Fi, and keep this page open. Reading the handout can then take several minutes.</p>
          <p>The AI files come from Hugging Face and GitHub. Your handout is not sent to them, or to anyone else.</p>
        </>
      )}
      <div role="alert">{problem && <p className={styles.problem}><strong>That did not work.</strong> {problem} You can try again, use a chatbot, or use the original sentences.</p>}</div>
      {work && (
        <div className={styles.work}>
          <h2 ref={status} tabIndex={-1}>{work.text}</h2>
          <progress max={100} value={work.percent} aria-label={work.text} />
          <p>{work.percent}%</p>
        </div>
      )}
      <p className="srOnly" role="status">{said}</p>
      <div className="row">
        {work ? <button type="button" className="button secondary" onClick={end}>Cancel</button> : (
          <>
            <button type="button" className="button secondary" onClick={onBack}>Back</button>
            <button type="button" ref={startButton} className="button" onClick={start}>{problem ? "Try again" : "Download and start"}</button>
            <button type="button" className="button secondary" onClick={onChatbot}>Use a chatbot instead</button>
            <button type="button" className="button secondary" onClick={onSkip}>Skip AI, use the original sentences</button>
          </>
        )}
      </div>
    </>
  );
}
