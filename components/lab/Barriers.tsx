"use client";
import { useState } from "react";
import { barriersFor, teacherNote } from "@/lib/guide/barriers";
import type { CheckedGuide } from "@/lib/guide/checks";
import { usePrefs } from "@/lib/prefs";
import styles from "./lab.module.css";

type Props = {
  guide: CheckedGuide;
  /** The student's own version of the note, once they have changed it. */
  edited?: string;
  onEdit: (note: string) => void;
  onBack: () => void;
  onNext: () => void;
};

export function Barriers({ guide, edited, onEdit, onBack, onNext }: Props) {
  const barriers = barriersFor(guide, usePrefs());
  const note = edited ?? teacherNote(guide, barriers);
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(note);
      setStatus("Note copied.");
    } catch {
      setStatus("Copying was blocked. Select the note and copy it yourself.");
    }
  }

  return (
    <>
      <div className="noPrint">
        <h1 tabIndex={-1}>Steps that may get in your way</h1>
        {barriers.length === 0 ? <p>LabSide found no barriers based on what you chose. Add your own to the note below.</p> : (
          <ul className={styles.list}>
            {barriers.map((b, i) => (
              <li key={i} className={styles.barrier}>
                <h2>Step {b.step}: {b.instruction}</h2>
                <p>{b.reason}</p>
                <ul>{b.suggestions.map((s) => <li key={s}>{s}</li>)}</ul>
                <p><strong>Ask your teacher before changing the lab.</strong></p>
              </li>
            ))}
          </ul>
        )}
        <h2 className={styles.gap}><label htmlFor="note">Note for your teacher</label></h2>
        <p>Change anything you like. LabSide never sends this. You copy or print it.</p>
        <textarea id="note" rows={14} value={note} onChange={(e) => onEdit(e.target.value)} />
        <div className="row">
          <button type="button" className="button secondary" onClick={copy}>Copy note</button>
          <button type="button" className="button secondary" onClick={() => window.print()}>Print note</button>
        </div>
        <p role="status">{status}</p>
        <div className={`row ${styles.gap}`}>
          <button type="button" className="button secondary" onClick={onBack}>Back</button>
          <button type="button" className="button" onClick={onNext}>Next: Bench mode</button>
        </div>
      </div>
      <div className={styles.printNote}>{note}</div>
    </>
  );
}
