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
export type Lab = { handout: string; guide: CheckedGuide; mode: string };

export function LabFlow({ samples }: { samples: Sample[] }) {
  const [stage, setStage] = useState(0);
  const [lab, setLab] = useState<Lab | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Each stage starts at its heading, for keyboard and screen reader users.
  useEffect(() => {
    if (moved.current) page.current?.querySelector("h1")?.focus();
  }, [stage]);

  // Notes live only in this tab, so warn before a refresh throws them away.
  const hasNotes = lab?.guide.steps.some((s) => s.note) ?? false;
  useEffect(() => {
    if (!hasNotes) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [hasNotes]);

  const go = (to: number) => {
    moved.current = true;
    setStage(to);
  };
  const start = (next: Lab) => {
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
      {stage === 3 && lab && <Barriers guide={lab.guide} onBack={() => go(2)} onNext={() => go(4)} />}
      {stage === 4 && lab && <Bench guide={lab.guide} setGuide={setGuide} onBack={() => go(3)} />}
    </div>
  );
}
