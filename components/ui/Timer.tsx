"use client";
import { useEffect, useRef, useState } from "react";
import { beep } from "@/lib/audio";
import styles from "./Timer.module.css";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const words = (s: number) => {
  const m = Math.floor(s / 60);
  return [m && `${m} minute${m === 1 ? "" : "s"}`, s % 60 && `${s % 60} seconds`].filter(Boolean).join(" ") || "0 seconds";
};

type Props = { seconds: number; extraTime: boolean; step: number; current: number };

/**
 * Always starts at the handout's time. extraTime adds an early warning; it never changes the lab.
 * A running timer stays on screen when the student moves to another step.
 */
export function Timer({ seconds, extraTime, step, current }: Props) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const endsAt = useRef(0);
  const warned = useRef(false);

  useEffect(() => {
    if (!running) return;
    // Measured against the clock, because browsers slow timers down in background tabs.
    const id = setInterval(() => {
      const now = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(now);
      if (now === 0) {
        setRunning(false);
        setMessage("Time is up.");
        beep();
      } else if (extraTime && now <= 60 && !warned.current) {
        warned.current = true;
        setMessage("One minute left.");
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, extraTime]);

  // Moving to another step clears an old message, so a finished timer goes away.
  useEffect(() => setMessage(""), [current]);

  function toggle() {
    if (!running) {
      const from = left || seconds;
      endsAt.current = Date.now() + from * 1000;
      warned.current = from <= 60;
      setLeft(from);
      setMessage("");
      beep(0); // unlocks sound on phones, which only allow it after a tap
    }
    setRunning(!running);
  }
  function extend() {
    endsAt.current += 60_000;
    warned.current = left + 60 <= 60;
    setLeft(left + 60);
    setMessage("Added 1 minute.");
  }

  const done = left === 0;
  const here = step === current;
  if (!here && !running && !message) return null;
  return (
    <section className={`${styles.timer} ${done ? styles.done : ""}`} aria-label={`Timer for step ${step}`}>
      {!here && <p><strong>Timer for step {step}</strong></p>}
      <p className={styles.time}><span aria-hidden="true">{clock(left)}</span><span className="srOnly">{words(left)} left</span></p>
      <div className="row">
        <button type="button" className="button" onClick={toggle}>{running ? "Pause" : done ? "Restart timer" : left === seconds ? "Start timer" : "Resume"}</button>
        <button type="button" className="button secondary" onClick={extend}>Add 1 minute</button>
      </div>
      <p className={styles.message} role="alert">{message && !here ? `Step ${step}: ${message}` : message}</p>
      <p>The handout says {words(seconds)}. Ask your teacher before waiting longer.</p>
    </section>
  );
}
