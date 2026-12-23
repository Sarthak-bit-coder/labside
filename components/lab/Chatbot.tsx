"use client";
import { useRef, useState } from "react";
import { chatbotPrompt, readReply } from "@/lib/ai/chatbot";
import type { CheckedGuide } from "@/lib/guide/checks";
import styles from "./lab.module.css";

type Props = {
  handout: string;
  reply: string;
  setReply: (reply: string) => void;
  onGuide: (guide: CheckedGuide) => void;
  onSkip: () => void;
  onBack: () => void;
};

export function Chatbot({ handout, reply, setReply, onGuide, onSkip, onBack }: Props) {
  const [copied, setCopied] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);
  const [problem, setProblem] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const prompt = chatbotPrompt(handout);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied("Prompt copied. Now paste it into your chatbot.");
    } catch {
      setShowPrompt(true);
      setCopied("Your browser blocked copying. Select the prompt below and copy it yourself.");
    }
  }
  function check() {
    const result = readReply(handout, reply);
    if ("guide" in result) return onGuide(result.guide);
    setProblem(result.problem);
    box.current?.focus();
  }

  return (
    <>
      <h1 tabIndex={-1}>Use any chatbot</h1>
      <p>Your chatbot splits the handout into steps. LabSide then checks every step against your handout.</p>
      <div className="safety"><p><strong>Before you copy:</strong> this sends your handout to the chatbot you choose. Remove names and anything private first.</p></div>
      <ol className={styles.list}>
        <li className={styles.numbered}>
          <span className={styles.number} aria-hidden="true">1</span>
          <div>
            <h2>Copy the prompt</h2>
            <p>It holds your handout and tells the chatbot exactly how to answer.</p>
            <button type="button" className="button" onClick={copy}>Copy prompt</button>
            <p role="status"><strong>{copied}</strong></p>
            <details open={showPrompt} onToggle={(e) => setShowPrompt(e.currentTarget.open)}>
              <summary>Read the prompt first</summary>
              <textarea readOnly rows={10} aria-label="The prompt" value={prompt} />
            </details>
          </div>
        </li>
        <li className={styles.numbered}>
          <span className={styles.number} aria-hidden="true">2</span>
          <div>
            <h2>Send it to your chatbot</h2>
            <p>Paste the prompt, send it, then copy the whole reply.</p>
          </div>
        </li>
        <li className={styles.numbered}>
          <span className={styles.number} aria-hidden="true">3</span>
          <div>
            <h2><label htmlFor="reply">Paste the reply here</label></h2>
            <textarea id="reply" ref={box} rows={6} value={reply} aria-invalid={Boolean(problem)} aria-describedby="reply-problem" onChange={(e) => { setReply(e.target.value); setProblem(""); }} />
            <div id="reply-problem" role="alert">{problem && <p className={styles.problem}><strong>That did not work.</strong> {problem}</p>}</div>
          </div>
        </li>
      </ol>
      <div className="row">
        <button type="button" className="button secondary" onClick={onBack}>Back</button>
        <button type="button" className="button" onClick={check}>Check this reply</button>
        <button type="button" className="button secondary" onClick={onSkip}>Skip AI, use the original sentences</button>
      </div>
    </>
  );
}
