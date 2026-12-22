"use client";
import type { Sample } from "@/lib/samples";
import styles from "./lab.module.css";

export function Add({ samples, onSample }: { samples: Sample[]; onSample: (s: Sample) => void }) {
  return (
    <>
      <h1 tabIndex={-1}>Add your lab</h1>
      <p>Pick a sample to try LabSide now.</p>
      <h2 className={styles.gap}>Sample labs</h2>
      <ul className={styles.list}>
        {samples.map((s) => (
          <li key={s.id} className={styles.sample}>
            <div>
              <h3>{s.name}</h3>
              <p>{s.info}</p>
            </div>
            <button type="button" className="button secondary" onClick={() => onSample(s)}>Open sample<span className="srOnly"> {s.name}</span></button>
          </li>
        ))}
      </ul>
      <p>Samples come with a saved guide, so they need no AI and no download.</p>
    </>
  );
}
