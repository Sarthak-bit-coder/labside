import { type RefObject, useEffect } from "react";

function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "The camera is blocked. Allow it in your browser’s site settings, then try again. You can also ask a partner to describe the color.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "Another app may be using the camera. Close it, then try again.";
  return "The camera could not start in this browser. You can ask a partner to describe the color.";
}

/** Shows the camera in the video while `on` is true. Leaving the panel always turns the camera off. */
export function useCamera(on: boolean, video: RefObject<HTMLVideoElement | null>, onProblem: (message: string) => void) {
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let closed = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 640 } }, audio: false });
        if (closed) return stream.getTracks().forEach((t) => t.stop());
        stream.getVideoTracks()[0].addEventListener("ended", () => onProblem("The camera stopped."));
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play();
        }
      } catch (error) {
        if (!closed) onProblem(cameraProblem(error));
      }
    })();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);
}

/** Reads one picture. It is drawn small, measured, and overwritten by the next one. Nothing is saved. */
export function readPicture(source: HTMLVideoElement | HTMLCanvasElement | null, small: HTMLCanvasElement | null): ImageData | null {
  const ctx = small?.getContext("2d", { willReadFrequently: true });
  if (!source || !ctx || (source instanceof HTMLVideoElement && source.readyState < 2)) return null;
  ctx.drawImage(source, 0, 0, 160, 120);
  return ctx.getImageData(0, 0, 160, 120);
}
