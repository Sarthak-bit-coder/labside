"use client";
import { useEffect, useRef, useState } from "react";
import { checkGuide, type CheckedGuide, guideFromHandout, placeSentence } from "@/lib/guide/checks";
import type { Sample } from "@/lib/samples";
import { Add, type How } from "./Add";
import { Barriers } from "./Barriers";
import { Bench } from "./Bench";
import { Chatbot } from "./Chatbot";
import { Device } from "./Device";
import { Helps } from "./Helps";
import { Review } from "./Review";
import styles from "./lab.module.css";

const STAGES = ["Add", "What helps", "Review", "Barriers", "Bench mode"];

/** One lab in progress. mode always tells the student where the guide came from. */
export type Lab = { handout: string; guide: CheckedGuide; mode: string; teacherNote?: string };

/** What the student has typed in the Add stage, and which of its screens is open. */
type Draft = { text: string; reply: string; how: How | null; screen: "add" | How };

// The lab in progress, kept in memory so that visiting another LabSide page does not lose it.
// It is not saved to the device: closing or refreshing the tab clears it, so warn first.
let kept: { stage: number; lab: Lab | null; draft: Draft } = { stage: 0, lab: null, draft: { text: "", reply: "", how: null, screen: "add" } };
const hasWork = (lab: Lab | null) => Boolean(lab && (lab.teacherNote || lab.guide.steps.some((s) => s.note)));
const warn = (e: BeforeUnloadEvent) => {
  if (hasWork(kept.lab)) e.preventDefault();
};

export function LabFlow({ samples }: { samples: Sample[] }) {
  const [stage, setStage] = useState(kept.stage);
  const [lab, setLab] = useState<Lab | null>(kept.lab);
  const [draft, setDraft] = useState(kept.draft);
  const page = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Each stage starts at its heading, for keyboard and screen reader users.
  useEffect(() => {
    if (moved.current) page.current?.querySelector("h1")?.focus();
  }, [stage, draft.screen]);

  useEffect(() => {
    kept = { stage, lab, draft };
    // Never removed, because the notes still need protecting on the other pages. Adding it twice does nothing.
    addEventListener("beforeunload", warn);
  }, [stage, lab, draft]);

  const go = (to: number) => {
    moved.current = true;
    setStage(to);
  };
  const change = (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part }));
  const open = (screen: Draft["screen"]) => {
    moved.current = true;
    change({ screen });
  };
  const mayReplace = () => !hasWork(lab) || confirm("Open this lab? Your notes from the current lab will be deleted.");
  const start = (next: Lab, asked = false) => {
    if (!asked && !mayReplace()) return;
    setLab(next);
    change({ screen: "add" });
    go(1);
  };
  const startWith = (guide: CheckedGuide, mode: string, asked = false) => start({ handout: draft.text, guide, mode }, asked);
  const skipAi = () => startWith(guideFromHandout(draft.text, "No AI was used, so this is the original sentence."), "Original sentences. No AI was used.");
  const setGuide = (guide: CheckedGuide) => setLab((l) => l && { ...l, guide });

  return (
    <div className="wrap stage" ref={page}>
      <div className={`${styles.progress} noPrint`}>
        <p>Stage {stage + 1} of 5: {STAGES[stage]}</p>
        <progress max={5} value={stage + 1} aria-label="Lab progress" />
      </div>
      {stage > 0 && lab && <p className="noPrint"><strong>{lab.guide.title}.</strong> {lab.mode}</p>}
      {stage === 0 && draft.screen === "chatbot" && (
        <Chatbot handout={draft.text} reply={draft.reply} setReply={(reply) => change({ reply })} onBack={() => open("add")} onSkip={skipAi}
          onGuide={(guide) => startWith(guide, "Made with a chatbot you chose.")} />
      )}
      {stage === 0 && draft.screen === "device" && (
        <Device handout={draft.text} mayStart={mayReplace} onBack={() => open("add")} onChatbot={() => open("chatbot")} onSkip={skipAi}
          onGuide={(guide) => startWith(guide, "Made by AI on this device.", true)} />
      )}
      {stage === 0 && draft.screen === "add" && (
        <Add samples={samples} text={draft.text} setText={(text) => change({ text })} how={draft.how} setHow={(how) => change({ how })} onHandout={open} onSample={(s) => start({ handout: s.handout, guide: checkGuide(s.handout, s.guide), mode: "Saved example. No AI is running." })} />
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
