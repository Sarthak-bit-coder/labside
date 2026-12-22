"use client";
import { useEffect } from "react";
import { type Prefs, setPrefs, usePrefs } from "@/lib/prefs";

export function DisplayControls() {
  const prefs = usePrefs();
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${prefs.textSize}%`;
    root.toggleAttribute("data-spacing", prefs.spacing);
    root.toggleAttribute("data-contrast", prefs.contrast);
  }, [prefs]);

  return (
    <details className="display">
      <summary>Display</summary>
      <div className="displayPanel">
        <label htmlFor="text-size">Text size</label>
        <select id="text-size" value={prefs.textSize} onChange={(e) => setPrefs({ textSize: Number(e.target.value) as Prefs["textSize"] })}>
          <option value={100}>Standard</option>
          <option value={125}>Large</option>
          <option value={150}>Largest</option>
        </select>
        <label className="check"><input type="checkbox" checked={prefs.spacing} onChange={(e) => setPrefs({ spacing: e.target.checked })} />More spacing</label>
        <label className="check"><input type="checkbox" checked={prefs.contrast} onChange={(e) => setPrefs({ contrast: e.target.checked })} />High contrast</label>
      </div>
    </details>
  );
}
