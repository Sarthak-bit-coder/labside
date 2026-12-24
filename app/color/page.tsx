import type { Metadata } from "next";
import { ColorFinder } from "@/components/watch/ColorFinder";

export const metadata: Metadata = { title: "What color is this?" };

export default function ColorPage() {
  return (
    <div className="wrap stage">
      <h1>What color is this?</h1>
      <p>Point your camera at a liquid, a test strip or a label. LabSide names the color on the screen and says it out loud when you ask.</p>
      <ColorFinder />
    </div>
  );
}
