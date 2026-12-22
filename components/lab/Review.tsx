"use client";
import { useRef, useState } from "react";
import type { CheckedGuide, CheckedStep } from "@/lib/guide/checks";
import { timerSeconds } from "@/lib/guide/text";
import { SafetyList } from "./SafetyList";
import styles from "./lab.module.css";

const EDITED = "You edited this step. Check it with your teacher.";
type Props = {
  guide: CheckedGuide;
  setGuide: (g: CheckedGuide) => void;
  place: (sentence: string) => void;
  onBack: () => void;
  onNext: () => void;
};

export function Review({ guide, setGuide, place, onBack, onNext }: Props) {
  const [status, setStatus] = useState("");
  const stepsHeading = useRef<HTMLHeadingElement>(null);
  const save = (index: number, text: string) => {
    const old = guide.steps[index];
    const step = { ...old, instruction: text, timerSeconds: timerSeconds(text), problems: [...new Set([...old.problems, EDITED])] };
    setGuide({ ...guide, steps: guide.steps.with(index, step) });
    setStatus(`Step ${index + 1} saved.`);
  };
  const toCheck = guide.steps.filter((s) => s.problems.length).length;

  return (
    <>
      <h1 tabIndex={-1}>Compare the guide with your handout</h1>
      <p>Read each step beside the sentence it came from. {toCheck ? `Steps that need a closer look: ${toCheck} of ${guide.steps.length}.` : "Every step passed LabSide’s checks, but the checks can miss things."}</p>
      <SafetyList warnings={guide.safety} />

      <h2 className={styles.gap}>Not placed in a step</h2>
      {guide.notPlaced.length === 0 ? <p>Every sentence was placed.</p> : (
        <ul className={styles.list}>
          {guide.notPlaced.map((s) => (
            <li key={s} className={styles.sample}>
              <p>“{s}”</p>
              <button type="button" className="button secondary small" onClick={() => { place(s); setStatus("Added as a step, in the handout’s order."); stepsHeading.current?.focus(); }}>
                Add as a step<span className="srOnly"> {s}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {guide.leftOut.length > 0 && (
        <>
          <h2 className={styles.gap}>Left out because it is not in your handout</h2>
          <p>The AI wrote these, but LabSide could not find them in the handout.</p>
          <ul>{guide.leftOut.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}

      <h2 className={styles.gap} ref={stepsHeading} tabIndex={-1}>Steps</h2>
      <p role="status">{status}</p>
      <ol className={styles.list}>
        {/* The key must not use the step number: adding a step would move an open edit onto another step. */}
        {guide.steps.map((s, i) => <Step key={`${s.source} ${guide.steps.slice(0, i).filter((x) => x.source === s.source).length}`} step={s} number={i + 1} onSave={(t) => save(i, t)} />)}
      </ol>
      <div className="row">
        <button type="button" className="button secondary" onClick={onBack}>Back</button>
        <button type="button" className="button" onClick={onNext}>Next: find barriers</button>
      </div>
    </>
  );
}

function Step({ step, number, onSave }: { step: CheckedStep; number: number; onSave: (text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const close = () => {
    setDraft(null);
    edit.current?.focus(); // Save and Cancel disappear, so focus needs somewhere to go
  };
  return (
    <li className={styles.reviewStep}>
      <span className={styles.number} aria-hidden="true">{number}</span>
      <div>
        {step.problems.length > 0 && <p className={styles.flag}>Check this step</p>}
        <h3><span className="srOnly">Step {number}: </span>{step.instruction}</h3>
        {step.problems.map((p) => <p key={p}>{p}</p>)}
        {step.expectedChange && <p>Change to watch for: {step.expectedChange.from} to {step.expectedChange.to}</p>}
        {draft !== null && (
          <>
            <p><label htmlFor={`edit-${number}`}>Your wording for step {number}</label></p>
            <textarea id={`edit-${number}`} rows={3} value={draft} autoFocus onChange={(e) => setDraft(e.target.value)} />
            <div className="row">
              <button type="button" className="button small" disabled={!draft.trim()} onClick={() => { onSave(draft.trim()); close(); }}>Save step {number}</button>
              <button type="button" className="button secondary small" onClick={close}>Cancel</button>
            </div>
          </>
        )}
      </div>
      <p className={styles.source}><strong>From the handout</strong><br />“{step.source}”</p>
      <button type="button" ref={edit} className="button secondary small" aria-expanded={draft !== null} onClick={() => setDraft(draft === null ? step.instruction : null)}>
        Edit<span className="srOnly"> step {number}</span>
      </button>
    </li>
  );
}
