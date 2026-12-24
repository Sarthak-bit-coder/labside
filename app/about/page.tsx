import type { Metadata } from "next";
import styles from "./about.module.css";

export const metadata: Metadata = { title: "About" };

const FLOW = [
  ["Your handout", "You paste it, or open a sample."],
  ["AI suggests steps", "On your device, or with a chatbot you choose."],
  ["Plain code checks", "Every step, number and warning, against the handout."],
  ["You review", "With your teacher, before the lab starts."],
  ["Bench mode", "One step at a time, with Color Watch."],
];
const MODES = [
  ["On this device", "The AI runs in your browser. Your handout never leaves. It needs a newer browser and a large one-time download."],
  ["With any chatbot", "You copy a prompt and paste the reply back. Your handout goes to the chatbot you pick."],
  ["Saved examples", "Three sample labs with guides made ahead of time. No AI runs, and nothing is downloaded."],
];

export default function About() {
  return (
    <div className="wrap stage">
      <h1>How LabSide works</h1>
      <p>AI makes a first draft. Plain code checks it. You and your teacher decide.</p>
      <ol className={styles.flow}>
        {FLOW.map(([name, text], i) => <li key={name} className={i === 2 ? styles.key : undefined}><strong>{i + 1}. {name}</strong>{text}</li>)}
      </ol>
      <p>Small AI models make more mistakes than big ones, and that is why step 3 exists. If a step does not match the handout, you see your teacher’s own sentence, marked “Check this step.”</p>

      <h2>Three ways to make a guide</h2>
      <dl className={styles.modes}>
        {MODES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
      </dl>

      <section className={styles.limits}>
        <h2>What LabSide cannot do</h2>
        <ul>
          <li>It cannot tell you that a lab is safe.</li>
          <li>Its checks can miss a mistake, so compare the guide with the handout.</li>
          <li>Lighting, shadows and shaky cameras can fool Color Watch and the color finder.</li>
          <li>It does not replace your teacher or your partner.</li>
        </ul>
      </section>

      <h2>Your privacy</h2>
      <p>There are no accounts, ads or tracking. Camera pictures are measured and thrown away at once. Your display choices stay on this device. Your notes stay in this tab until you export them.</p>
      <p>If you use the on-device AI, your browser downloads the AI files from Hugging Face, GitHub and jsDelivr. Like any website, they can see that your device asked for the files. They never get your handout or your pictures.</p>

      <h2>How it was made</h2>
      <p>A high school student planned and directed LabSide. Claude, an AI assistant, wrote most of the code and the sample labs.</p>
      <p>LabSide is built with Next.js, React and Zod. The on-device AI is Qwen2.5 1.5B, run by WebLLM, and SmolVLM 256M, run by Transformers.js. The typeface is Atkinson Hyperlegible, from the Braille Institute.</p>
    </div>
  );
}
