"use client";
import { useRef, useState } from "react";
import { HANDOUT_LIMIT } from "@/lib/ai/chatbot";
import { splitSentences } from "@/lib/guide/text";
import type { Sample } from "@/lib/samples";
import styles from "./lab.module.css";

type Props = { samples: Sample[]; onSample: (s: Sample) => void; text: string; setText: (text: string) => void; onHandout: () => void };

export function Add({ samples, onSample, text, setText, onHandout }: Props) {
  const [problem, setProblem] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  // A long handout is refused, never cut: a cut could silently drop the last steps or a warning.
  function submit() {
    const found = !splitSentences(text).length ? "Paste your handout first."
      : text.length > HANDOUT_LIMIT ? `This handout is ${(text.length - HANDOUT_LIMIT).toLocaleString("en-US")} characters too long. Paste one lab at a time.` : "";
    setProblem(found);
    if (found) box.current?.focus();
    else onHandout();
  }

  return (
    <>
      <h1 tabIndex={-1}>Add your lab</h1>
      <p>Pick a sample to try LabSide now, or paste your teacher’s handout.</p>
      <h2 className={styles.gap}>Sample labs</h2>
      <ul className={styles.list}>
        {samples.map((s) => (
          <li key={s.id} className={styles.sample}>
            <span className={styles.swatch} aria-hidden="true">{s.colors.map((c) => <span key={c} style={{ background: c }} />)}</span>
            <div>
              <h3>{s.name}</h3>
              <p>{s.info}</p>
            </div>
            <button type="button" className="button secondary" onClick={() => onSample(s)}>Open sample<span className="srOnly"> {s.name}</span></button>
          </li>
        ))}
      </ul>
      <p>Samples come with a saved guide, so they need no AI and no download.</p>

      <h2 className={styles.gap} id="your-handout">Your handout</h2>
      <label htmlFor="handout">Paste the text here, up to {HANDOUT_LIMIT.toLocaleString("en-US")} characters</label>
      <textarea id="handout" ref={box} rows={8} value={text} aria-invalid={Boolean(problem)} aria-describedby="handout-count handout-problem" onChange={(e) => { setText(e.target.value); setProblem(""); }} />
      <p id="handout-count">{text.length.toLocaleString("en-US")} characters so far</p>
      <div id="handout-problem" role="alert">{problem && <p className={styles.problem}>{problem}</p>}</div>
      <button type="button" className="button" onClick={submit}>Make my bench guide</button>
    </>
  );
}
