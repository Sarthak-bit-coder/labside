"use client";
import { useEffect, useRef, useState } from "react";
import { Timer } from "@/components/ui/Timer";
import { ColorFinder } from "@/components/watch/ColorFinder";
import { ColorWatch } from "@/components/watch/ColorWatch";
import { colorTarget } from "@/lib/color/names";
import type { CheckedGuide } from "@/lib/guide/checks";
import { usePrefs } from "@/lib/prefs";
import { labRecord } from "@/lib/record";
import { speak, stopSpeaking } from "@/lib/speech";
import { SafetyList } from "./SafetyList";
import styles from "./lab.module.css";

type Props = { guide: CheckedGuide; setGuide: (g: CheckedGuide) => void; onBack: () => void };

export function Bench(props: Props) {
  const { guide, onBack } = props;
  const [approved, setApproved] = useState(false);
  const [started, setStarted] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const wasStarted = useRef(false);
  useEffect(() => {
    if (wasStarted.current && !started) title.current?.focus();
    wasStarted.current = started;
  }, [started]);
  if (started) return <Steps {...props} onBack={() => setStarted(false)} />;
  return (
    <>
      <h1 ref={title} tabIndex={-1}>Before you start</h1>
      <SafetyList warnings={guide.safety} />
      <h2>Materials</h2>
      {guide.materials.length ? <ul>{guide.materials.map((m) => <li key={m}>{m}</li>)}</ul> : <p>LabSide found no materials list. Check the handout.</p>}
      <label className="check">
        <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
        I compared this with the original handout, and my teacher approved any changes
      </label>
      <p id="locked">{approved ? "Bench mode is ready." : "Tick the box to unlock Bench mode."}</p>
      <div className="row">
        <button type="button" className="button secondary" onClick={onBack}>Back</button>
        <button type="button" className="button" disabled={!approved} aria-describedby="locked" onClick={() => setStarted(true)}>Start the lab</button>
      </div>
    </>
  );
}

function Steps({ guide, setGuide, onBack }: Props) {
  const prefs = usePrefs();
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false); // which way the last move went, so the new step slides in from that side
  const [camera, setCamera] = useState<"watch" | "find" | null>(null); // one camera tool at a time
  const heading = useRef<HTMLHeadingElement>(null);
  const watchButton = useRef<HTMLButtonElement>(null);
  const findButton = useRef<HTMLButtonElement>(null);
  const step = guide.steps.at(index);
  const spoken = step
    ? [...step.warnings.map((w) => `Safety: ${w}`), `Step ${index + 1}. ${step.instruction}`].join(" ")
    : "You reached the end of the lab.";

  // Moving focus to the heading makes a screen reader read the new step, so nothing else announces it.
  // It depends on the step only: changing a setting must not move focus.
  useEffect(() => {
    heading.current?.focus();
    if (prefs.readAloud) speak(spoken);
    return stopSpeaking;
  }, [index]);

  function go(to: number) {
    setCamera(null);
    setBack(to < index);
    setIndex(to);
  }
  function repeat() {
    heading.current?.focus();
    if (prefs.readAloud) speak(spoken);
  }
  function download() {
    const url = URL.createObjectURL(new Blob([labRecord(guide, new Date())], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "lab-record.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Every timer stays mounted, so moving between steps never stops one. The key lets React keep them on the last screen too.
  const timers = (
    <div key="timers">
      {guide.steps.map((s, i) => s.timerSeconds && <Timer key={i} seconds={s.timerSeconds} extraTime={prefs.extraTime} step={i + 1} current={index + 1} />)}
    </div>
  );

  if (!step) {
    return (
      <>
        <h1 ref={heading} tabIndex={-1}>You reached the end of the lab</h1>
        <p>Your notes are only in this tab. Export them before you close it.</p>
        {timers}
        <div className="row">
          <button type="button" className="button secondary" onClick={() => go(index - 1)}>Back</button>
          <button type="button" className="button" onClick={download}>Export lab record</button>
          <button type="button" className="button secondary" onClick={onBack}>Leave Bench mode</button>
        </div>
      </>
    );
  }

  // Match on a material's last word ("three clear cups" is used when a step says "cup").
  const materials = guide.materials.filter((m) => step.instruction.toLowerCase().includes(m.toLowerCase().replace(/^(one|two|three|four|five|six) (clear )?|s$/g, "")));
  const change = step.expectedChange;
  // Bubbles and solids have no color to measure, and unknown color words have no target.
  const canWatch = change && (change.kind === "color" || change.kind === "cloudiness") && colorTarget(change.to);
  return (
    <>
      <h1 className={styles.benchTitle}>Bench mode: step {index + 1} of {guide.steps.length}</h1>
      {step.warnings.length > 0 && (
        <div className="safety">{step.warnings.map((w) => <p key={w}><strong>Safety:</strong> {w}</p>)}</div>
      )}
      <div key={index} className={styles.bench} data-back={back || undefined}>
        <span className={styles.bigNumber} aria-hidden="true">{index + 1}</span>
        <div>
          {step.problems.length > 0 && <p className={styles.flag}>Check this step</p>}
          <h2 ref={heading} tabIndex={-1} className={styles.instruction}><span className="srOnly">Step {index + 1}: </span>{step.instruction}</h2>
          {step.problems.map((p) => <p key={p}>{p}</p>)}
          {step.problems.length > 0 && step.instruction !== step.source && <p>Handout: “{step.source}”</p>}
          {materials.length > 0 && <p>You need: {materials.join(", ")}</p>}
          {change && prefs.words && <p>Change to watch for: {change.from} to {change.to}</p>}
        </div>
      </div>
      <div className={`row ${styles.cameraButtons}`}>
        {canWatch && camera !== "watch" && <button type="button" ref={watchButton} className="button secondary" onClick={() => setCamera("watch")}>Watch for this color</button>}
        {camera !== "find" && <button type="button" ref={findButton} className="button secondary" onClick={() => setCamera("find")}>What color is this?</button>}
      </div>
      {camera === "find" && (
        <ColorFinder onClose={() => {
          setCamera(null);
          setTimeout(() => findButton.current?.focus());
        }} />
      )}
      {canWatch && camera === "watch" && (
        <ColorWatch from={change.from} to={change.to} onClose={() => {
          setCamera(null);
          setTimeout(() => watchButton.current?.focus());
        }} />
      )}
      {timers}
      <div className={styles.benchButtons}>
        <button type="button" className="button secondary" onClick={() => (index ? go(index - 1) : onBack())}>Back</button>
        <button type="button" className="button secondary" onClick={repeat}>Repeat</button>
        <button type="button" className="button" onClick={() => go(index + 1)}>Next</button>
      </div>
      <h3 className={styles.gap}><label htmlFor="step-note">Notes for step {index + 1}</label></h3>
      <textarea id="step-note" rows={3} value={step.note} onChange={(e) => setGuide({ ...guide, steps: guide.steps.with(index, { ...step, note: e.target.value }) })} />
      {!prefs.oneStep && (
        <>
          <h3 className={styles.gap}>All steps</h3>
          <ol>{guide.steps.map((s, i) => <li key={i} aria-current={i === index ? "step" : undefined}>{i === index && <strong>Now: </strong>}{s.instruction}</li>)}</ol>
        </>
      )}
    </>
  );
}
