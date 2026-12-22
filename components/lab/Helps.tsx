"use client";
import { setPrefs, usePrefs } from "@/lib/prefs";
import styles from "./lab.module.css";

export function Helps({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const prefs = usePrefs();
  const box = (key: "words" | "sound" | "oneStep" | "readAloud" | "extraTime", label: string) => (
    <label className="check">
      <input type="checkbox" checked={prefs[key]} onChange={(e) => setPrefs({ [key]: e.target.checked })} />
      {label}
    </label>
  );
  return (
    <>
      <h1 tabIndex={-1}>What helps you?</h1>
      <p>Choose anything that makes a lab easier. Your choices stay on this device.</p>
      <fieldset className={styles.choices}>
        <legend className="srOnly">What helps</legend>
        {box("words", "Describe colors in words")}
        {box("sound", "Sound cues for color changes")}
        <label className="check">
          <input type="checkbox" checked={prefs.textSize > 100} onChange={(e) => setPrefs({ textSize: e.target.checked ? 125 : 100 })} />
          Large text
        </label>
        {box("oneStep", "Show one step at a time")}
        {box("readAloud", "Read steps aloud. Leave this off if you use a screen reader.")}
        {box("extraTime", "Extra time on timers: a warning one minute before they end")}
      </fieldset>
      <div className="row">
        <button type="button" className="button secondary" onClick={onBack}>Back</button>
        <button type="button" className="button" onClick={onNext}>Next: review the guide</button>
      </div>
    </>
  );
}
