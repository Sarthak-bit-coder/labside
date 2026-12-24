"use client";
import { useEffect, useRef, useState } from "react";
import { identifyColor } from "@/lib/color/identify";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech";
import { readPicture, useCamera } from "./camera";
import styles from "./watch.module.css";

/** Names the color of whatever is in the middle of the camera picture. */
export function ColorFinder({ onClose }: { onClose?: () => void }) {
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState("");
  const [seen, setSeen] = useState("");
  const [answer, setAnswer] = useState({ text: "", count: 0 });
  const video = useRef<HTMLVideoElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useCamera(on, video, (message) => {
    setProblem(message);
    setOn(false);
  });

  // The button just pressed disappears when the camera turns on or off, so focus moves to the heading.
  const opened = useRef(Boolean(onClose)); // false when the page itself loads with this panel
  useEffect(() => {
    if (opened.current) heading.current?.focus();
    opened.current = true;
  }, [on]);

  // Twice a second is fast enough to follow, and slow enough to read.
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const picture = readPicture(video.current, small.current);
      if (picture) setSeen(identifyColor(picture));
    }, 500);
    return () => {
      clearInterval(id);
      setSeen("");
      stopSpeaking();
    };
  }, [on]);

  function say() {
    const picture = readPicture(video.current, small.current);
    const text = picture ? `The camera sees ${identifyColor(picture)}` : "The camera has no picture yet. Try again in a moment.";
    setAnswer({ text, count: answer.count + 1 });
    speak(text);
  }

  return (
    <section className={`${styles.watch} ${onClose ? styles.opened : ""}`} aria-labelledby="finder-heading">
      <h2 id="finder-heading" ref={heading} tabIndex={-1}>Color finder</h2>
      <p><strong>The camera can be fooled by lighting. Your teacher’s instructions come first.</strong></p>
      <p role="alert">{problem}</p>
      {!on ? (
        <>
          <p>LabSide needs your camera to measure the color in the middle of the picture. Nothing is recorded, saved or sent. Hold the camera close, so the color fills the square. Something white in view helps.</p>
          <div className="row">
            <button type="button" className="button" onClick={() => { setProblem(""); setAnswer({ text: "", count: 0 }); setOn(true); }}>Turn on camera</button>
            {onClose && <button type="button" className="button secondary" onClick={onClose}>Close color finder</button>}
          </div>
        </>
      ) : (
        <div className={styles.columns}>
          <div className={styles.view}>
            <video ref={video} playsInline muted aria-label="Live camera view" />
            <span className={styles.square} aria-hidden="true" />
          </div>
          <div className={styles.readout}>
            <p>The camera sees:</p>
            <p className={styles.status}>{seen || "nothing yet"}</p>
            <div className="row" style={{ marginTop: "1.25rem" }}>
              <button type="button" className="button" onClick={say}>Say the color</button>
              <button type="button" className="button secondary" onClick={() => { setOn(false); onClose?.(); }}>Turn off camera</button>
            </div>
          </div>
        </div>
      )}
      <canvas ref={small} width={160} height={120} hidden />
      {/* The button speaks out loud. A screen reader gets the text only when the browser has no voice, so two voices never overlap. */}
      <div className="srOnly" role="status">{answer.count > 0 && !(canSpeak() && speechSynthesis.getVoices().length > 0) && <p key={answer.count}>{answer.text}</p>}</div>
    </section>
  );
}
