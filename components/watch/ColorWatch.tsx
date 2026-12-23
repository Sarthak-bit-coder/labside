"use client";
import { type RefObject, useEffect, useRef, useState } from "react";
import { beep, startTone, type Tone } from "@/lib/audio";
import { type Lab, type Rgb, rgbToLab } from "@/lib/color/lab";
import { colorTarget, describeColor } from "@/lib/color/names";
import { alreadyThere, correctLight, startTracking, track, type Tracker, usableWhite } from "@/lib/color/progress";
import { brightest, centerColor } from "@/lib/color/sample";
import { usePrefs } from "@/lib/prefs";
import { speak } from "@/lib/speech";
import { Describe } from "./Describe";
import styles from "./watch.module.css";

const ANNOUNCE_MS = 3000;

type Props = {
  from: string;
  to: string;
  /** What changes: color or cloudiness. */
  kind?: string;
  /** A canvas to read instead of a camera, for the simulated test. */
  simulated?: RefObject<HTMLCanvasElement | null>;
  onStart?: () => void;
  onClose?: () => void;
};

function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "The camera is blocked. Allow it in your browser’s site settings, then try again. You can also ask a partner to describe the color.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "Another app may be using the camera. Close it, then try again.";
  return "The camera could not start in this browser. You can ask a partner to describe the color.";
}

export function ColorWatch({ from, to, kind = "color", simulated, onStart, onClose }: Props) {
  const prefs = usePrefs();
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState("");
  const [seen, setSeen] = useState("");
  const [count, setCount] = useState(0);
  const [tracker, setTracker] = useState<Tracker | null>(null);
  const [muteChoice, setMuteChoice] = useState<boolean | null>(null);
  const muted = muteChoice ?? !prefs.sound; // the saved choice, until the button is used
  const [volume, setVolume] = useState(40);
  const [polite, setPolite] = useState("");

  const video = useRef<HTMLVideoElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const tone = useRef<Tone | null>(null);
  const run = useRef<{ start: Lab; white: Rgb | null; tracker: Tracker; said: { at: number; status: string; percent: number } } | null>(null);
  const target = colorTarget(to);

  // The button just pressed disappears when the camera turns on or off, so focus needs a new home.
  // On first showing, take focus only if the student opened this panel, not when a page loads with it.
  const shown = useRef(Boolean(onClose));
  useEffect(() => {
    if (shown.current) heading.current?.focus();
    shown.current = true;
  }, [on]);

  /** Reads one picture. It is drawn small, measured, and overwritten by the next one. Nothing is saved. */
  function look() {
    const source = simulated ? simulated.current : video.current;
    const ctx = small.current?.getContext("2d", { willReadFrequently: true });
    if (!source || !ctx || (source instanceof HTMLVideoElement && source.readyState < 2)) return null;
    ctx.drawImage(source, 0, 0, 160, 120);
    return ctx.getImageData(0, 0, 160, 120);
  }

  // Camera on and off. Leaving the panel always turns the camera off.
  useEffect(() => {
    if (!on || simulated) return;
    let stream: MediaStream | null = null;
    let closed = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 640 } }, audio: false });
        if (closed) return stream.getTracks().forEach((t) => t.stop());
        stream.getVideoTracks()[0].addEventListener("ended", () => {
          setProblem("The camera stopped.");
          stop();
        });
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play();
        }
      } catch (error) {
        if (closed) return;
        setProblem(cameraProblem(error));
        setOn(false);
      }
    })();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on, simulated]);

  // One pass per camera frame, about 15 times a second.
  const frame = useRef(() => {});
  frame.current = () => {
    const view = look();
    if (!view) return;
    const center = centerColor(view);
    setSeen(describeColor(rgbToLab(center)));
    const current = run.current;
    if (!current || !target) {
      return;
    }
    const now = performance.now();
    const before = current.tracker.status;
    const next = track(current.tracker, current.start, rgbToLab(correctLight(center, current.white)), target, now);
    current.tracker = next;
    setTracker(next);
    tone.current?.set(next.progress, muted ? 0 : (volume / 100) * 0.4);

    const percent = Math.round(next.progress * 100);
    if (next.status === "change detected" && before !== "change detected") {
      if (!muted) beep((volume / 100) * 0.5);
      navigator.vibrate?.([200, 100, 200]);
      if (prefs.readAloud) speak("Change detected");
      current.said = { at: now, status: next.status, percent };
      return;
    }
    // At most one polite update every 3 seconds, and only when there is something new.
    const { said } = current;
    if (now - said.at >= ANNOUNCE_MS && next.status !== "change detected" && next.status !== "waiting" && (next.status !== said.status || Math.abs(percent - said.percent) >= 10)) {
      current.said = { at: now, status: next.status, percent };
      const text = `${next.status}. ${describeColor(next.smoothed)}, ${percent} percent`;
      setPolite(text);
      if (prefs.readAloud) speak(text);
    }
  };
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => frame.current(), 66);
    return () => clearInterval(id);
  }, [on]);
  useEffect(() => () => tone.current?.stop(), []);

  function begin() {
    const view = look();
    if (!view || !target) return setProblem("The camera has no picture yet. Try again in a moment.");
    const center = centerColor(view);
    const bright = brightest(view);
    const white = usableWhite(bright, center);
    const start = rgbToLab(correctLight(center, white));
    if (Math.max(...bright) < 50) return setProblem("The picture is too dark to measure. Add light, then set the starting color again.");
    if (alreadyThere(start, target)) return setProblem(`The liquid already looks close to ${to}, so Color Watch cannot follow this change.`);
    setProblem("");
    const now = performance.now();
    run.current = { start, white, tracker: startTracking(start, now), said: { at: now, status: "waiting", percent: 0 } };
    setTracker(run.current.tracker);
    setPolite(`Starting color set: ${describeColor(start)}. Watching for ${to}.`);
    tone.current?.stop();
    tone.current = startTone();
    onStart?.();
  }
  useEffect(() => {
    if (count === 0) return;
    const id = setTimeout(() => {
      if (count === 1) begin();
      setCount(count - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [count]);

  function stop() {
    tone.current?.stop();
    tone.current = null;
    run.current = null;
    setTracker(null);
    setCount(0);
    setOn(false);
  }

  if (!target) return null;
  const percent = tracker ? Math.round(tracker.progress * 100) : 0;
  return (
    <section className={styles.watch} aria-labelledby="watch-heading">
      <h2 id="watch-heading" ref={heading} tabIndex={-1}>Color Watch: {from} to {to}</h2>
      <p><strong>The camera can be fooled by lighting. Your teacher’s instructions come first.</strong></p>
      <p role="alert">{problem}</p>

      {!on ? (
        <>
          {simulated ? <p>This test reads the animation on this page, so it needs no camera.</p> : (
            <p>LabSide needs your camera to measure the color in the middle of the picture. Nothing is recorded, saved or sent. Rest your device so it stays still, about a hand’s length from the beaker. A white card behind the beaker helps.</p>
          )}
          <div className="row">
            <button type="button" className="button" onClick={() => { setProblem(""); setOn(true); }}>{simulated ? "Turn on Color Watch" : "Turn on camera"}</button>
            {onClose && <button type="button" className="button secondary" onClick={onClose}>Close Color Watch</button>}
          </div>
        </>
      ) : (
        <div className={styles.columns}>
          {!simulated && (
            <div className={styles.view}>
              <video ref={video} playsInline muted aria-label="Live camera view" />
              <span className={styles.square} aria-hidden="true" />
            </div>
          )}
          <div className={styles.readout}>
            {tracker ? (
              <>
                <p className={styles.status}>{tracker.status === "waiting" ? "Watching for the change" : tracker.status}</p>
                <p className={styles.colors}>{describeColor(tracker.smoothed)} <span aria-hidden="true">→</span><span className="srOnly">to</span> {to}, {percent}%</p>
                <progress max={100} value={percent} aria-label="Progress toward the expected color" />
              </>
            ) : (
              <p className={styles.colors}>{count ? `Setting the starting color in ${count}` : `The camera sees: ${seen || "nothing yet"}`}</p>
            )}
            <div className="row">
              <button type="button" className="button" onClick={begin}>{tracker ? "Set starting color again" : "Set starting color"}</button>
              <button type="button" className="button secondary" onClick={() => { startTone()?.stop(); setPolite("Setting the starting color in 3 seconds."); setCount(3); }}>Set it in 3 seconds</button>
              <button type="button" className="button secondary" aria-pressed={muted} onClick={() => setMuteChoice(!muted)}>Mute sound</button>
              <button type="button" className="button secondary" onClick={() => { stop(); onClose?.(); }}>{simulated ? "Turn off" : "Turn off camera"}</button>
            </div>
            <label htmlFor="volume">Tone volume</label>
            <input id="volume" type="range" min={0} max={100} step={10} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
            <Describe source={() => (simulated ? simulated.current : video.current)} measured={tracker ? describeColor(tracker.smoothed) : seen} kind={kind} />
          </div>
        </div>
      )}
      <canvas ref={small} width={160} height={120} hidden />
      <p className="srOnly" aria-live="polite">{polite}</p>
      <p className="srOnly" role="alert">{tracker?.status === "change detected" ? "Change detected" : ""}</p>
    </section>
  );
}
