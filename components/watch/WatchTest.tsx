"use client";
import { useEffect, useRef, useState } from "react";
import { ColorWatch } from "./ColorWatch";
import styles from "./watch.module.css";

const FADE_MS = 15_000;
const BLUE = [40, 80, 185];
const CLEAR = [238, 241, 240];

/** Draws a beaker in front of a white card. t runs from 0 (blue) to 1 (colorless). */
function draw(canvas: HTMLCanvasElement, t: number) {
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#aebdb9";
  ctx.fillRect(0, 0, 640, 480);
  ctx.fillStyle = "#f4f6f5";
  ctx.fillRect(80, 30, 480, 420);
  ctx.fillStyle = `rgb(${BLUE.map((v, i) => Math.round(v + (CLEAR[i] - v) * t)).join(" ")})`;
  ctx.fillRect(200, 170, 240, 240);
  ctx.strokeStyle = "#12263a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(196, 80);
  ctx.lineTo(196, 410);
  ctx.lineTo(444, 410);
  ctx.lineTo(444, 80);
  ctx.moveTo(196, 170);
  ctx.lineTo(444, 170);
  ctx.stroke();
}

export function WatchTest() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [real, setReal] = useState(false);

  useEffect(() => {
    if (startedAt === null) return draw(canvas.current!, 0);
    const id = setInterval(() => {
      const t = Math.min(1, (performance.now() - startedAt) / FADE_MS);
      draw(canvas.current!, t);
      if (t === 1) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [startedAt]);

  return (
    <>
      <canvas ref={canvas} width={640} height={480} className={styles.beaker} role="img" aria-label="A drawing of a beaker. Its liquid fades from blue to colorless." />
      <div className="row" style={{ marginTop: "1rem" }}>
        <button type="button" className="button secondary" onClick={() => setStartedAt(performance.now())}>Play the fade</button>
        <button type="button" className="button secondary" onClick={() => setStartedAt(null)}>Back to blue</button>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: "1.5rem 0 0" }}>
        <legend><strong>What should Color Watch look at?</strong></legend>
        <label className="check"><input type="radio" name="source" checked={!real} onChange={() => setReal(false)} />The animation above, with no camera</label>
        <label className="check"><input type="radio" name="source" checked={real} onChange={() => setReal(true)} />My camera</label>
      </fieldset>
      {real ? <ColorWatch key="camera" from="blue" to="colorless" />
        : <ColorWatch key="simulated" from="blue" to="colorless" simulated={canvas} onStart={() => setStartedAt(performance.now())} />}
    </>
  );
}
