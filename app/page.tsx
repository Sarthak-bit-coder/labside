import Link from "next/link";
import { checkGuide } from "@/lib/guide/checks";
import { loadSamples } from "@/lib/samples";
import styles from "./home.module.css";

// The fade from blue-black to colorless, drawn as five beakers with a rising note under each.
const FADE = [0, 0.3, 0.55, 0.8, 1].map((t) => ({
  color: `rgb(${[[27, 238], [35, 243], [72, 241]].map(([from, to]) => Math.round(from + (to - from) * t)).join(" ")})`,
  note: `${1 + t * 4}rem`,
}));

export default function Home() {
  // The example is the real sample lab after the real checks, so this page always shows what LabSide does.
  const sample = loadSamples().find((s) => s.id === "vitamin-c")!;
  const { steps } = checkGuide(sample.handout, sample.guide);
  const number = steps.findIndex((s) => s.expectedChange?.to === "colorless");
  const step = steps[number];
  const paragraph = sample.handout.split("\n").find((line) => line.includes(step.source))!.replace(/^\d+\.\s*/, "");
  const [before, after] = paragraph.split(step.source);

  return (
    <>
      <section className={`wrap ${styles.hero}`}>
        <h1>Run the lab yourself, one step at a time</h1>
        <p>LabSide turns your teacher’s handout into a bench guide. When a step depends on a color, your camera watches for it and tells you with sound.</p>
        <div className="row">
          <Link className="button" href="/lab">Try a sample lab</Link>
          <Link className="button secondary" href="/lab#your-handout">Add your lab</Link>
        </div>
      </section>

      <section className={styles.tint} aria-label="Example">
        <div className={`wrap ${styles.columns}`}>
          <div>
            <h2>On the handout</h2>
            <p className={styles.handout}>{before}<mark>{step.source}</mark>{after}</p>
          </div>
          <div className={styles.wide}>
            <h2>In LabSide</h2>
            <div className={styles.card}>
              {step.warnings.map((w) => <p key={w} className={styles.warning}><strong>Safety:</strong> {w}</p>)}
              <div className={styles.step}>
                <span className={styles.number} aria-hidden="true">{number + 1}</span>
                <div>
                  <h3><span className="srOnly">Step {number + 1}: </span>{step.instruction}</h3>
                  <p>Change to watch for: {step.expectedChange!.from} to {step.expectedChange!.to}</p>
                  <Link className="button" href="/watch-test">Watch for this color</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={`wrap ${styles.columns} ${styles.middle}`}>
        <div className={styles.wide} role="img" aria-label="Five beakers of liquid fading from blue-black to colorless. A bar under each one grows taller, from a low note to a high note.">
          <div className={styles.beakers}>
            {FADE.map((b) => (
              <div key={b.note}>
                <div className={styles.beaker}><div style={{ background: b.color }} /></div>
                <div className={styles.note}><div style={{ height: b.note }} /></div>
              </div>
            ))}
          </div>
          <div className={styles.ends}><span>Low note</span><span>High note</span></div>
        </div>
        <div>
          <h2>Hear a color change</h2>
          <p>As the liquid gets closer to the color in your handout, the tone rises. LabSide also says and shows “changing,” “almost there” and “change detected.”</p>
          <Link className="button secondary" href="/watch-test">Try it without a camera</Link>
        </div>
      </section>

      <section className={styles.dark}>
        <div className="wrap">
          <h2>How it works</h2>
          <ol>
            <li>Paste your handout. AI splits it into steps, and LabSide finds the color changes.</li>
            <li>Plain code checks every step against the handout, and you and your teacher review it.</li>
            <li>Work through one step at a time, with your camera watching for the right color.</li>
          </ol>
          <p>The AI can run on your device, so your handout and camera stay with you. If you choose to use a chatbot instead, LabSide tells you before anything is shared.</p>
        </div>
      </section>
    </>
  );
}
