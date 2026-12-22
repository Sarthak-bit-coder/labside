"use client";
import { useEffect, useRef, useState } from "react";
import { checkGuide, type CheckedGuide, placeSentence } from "@/lib/guide/checks";
import type { Sample } from "@/lib/samples";
import { Add } from "./Add";
import { Barriers } from "./Barriers";
import { Bench } from "./Bench";
import { Helps } from "./Helps";
import { Review } from "./Review";
import styles from "./lab.module.css";

const STAGES = ["Add", "What helps", "Review", "Barriers", "Bench mode"];

/** One lab in progress. mode always tells the student where the guide came from. */
export type Lab = { handout: string; guide: CheckedGuide; mode: string; teacherNote?: string };

// The lab in progress, kept in memory so that visiting another LabSide page does not lose it.
// It is not saved to the device: closing or refreshing the tab clears it, so warn first.
let kept: { stage: number; lab: Lab | null } = { stage: 0, lab: null };
const hasWork = (lab: Lab | null) => Boolean(lab && (lab.teacherNote || lab.guide.steps.some((s) => s.note)));
const warn = (e: BeforeUnloadEvent) => {
  if (hasWork(kept.lab)) e.preventDefault();
};

export function LabFlow({ samples }: { samples: Sample[] }) {
  const [stage, setStage] = useState(kept.stage);
  const [lab, setLab] = useState<Lab | null>(kept.lab);
  const page = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Each stage starts at its heading, for keyboard and screen reader users.
  useEffect(() => {
    if (moved.current) page.current?.querySelector("h1")?.focus();
  }, [stage]);

  useEffect(() => {
    kept = { stage, lab };
    // Never removed, because the notes still need protecting on the other pages. Adding it twice does nothing.
    addEventListener("beforeunload", warn);
  }, [stage, lab]);

  const go = (to: number) => {
    moved.current = true;
    setStage(to);
  };
  const start = (next: Lab) => {
    if (hasWork(lab) && !confirm("Open this lab? Your notes from the current lab will be deleted.")) return;
    setLab(next);
    go(1);
  };
  const setGuide = (guide: CheckedGuide) => setLab((l) => l && { ...l, guide });

  return (
    <div className="wrap stage" ref={page}>
      <div className={`${styles.progress} noPrint`}>
        <p>Stage {stage + 1} of 5: {STAGES[stage]}</p>
        <progress max={5} value={stage + 1} aria-label="Lab progress" />
      </div>
      {stage > 0 && lab && <p className="noPrint"><strong>{lab.guide.title}.</strong> {lab.mode}</p>}
      {stage === 0 && (
        <Add samples={samples} onSample={(s) => start({ handout: s.handout, guide: checkGuide(s.handout, s.guide), mode: "Saved example. No AI is running." })} />
      )}
      {stage === 1 && <Helps onBack={() => go(0)} onNext={() => go(2)} />}
      {stage === 2 && lab && (
        <Review guide={lab.guide} setGuide={setGuide} place={(s) => setGuide(placeSentence(lab.handout, lab.guide, s))} onBack={() => go(1)} onNext={() => go(3)} />
      )}
      {stage === 3 && lab && <Barriers guide={lab.guide} edited={lab.teacherNote} onEdit={(teacherNote) => setLab({ ...lab, teacherNote })} onBack={() => go(2)} onNext={() => go(4)} />}
      {stage === 4 && lab && <Bench guide={lab.guide} setGuide={setGuide} onBack={() => go(3)} />}
    </div>
  );
}
