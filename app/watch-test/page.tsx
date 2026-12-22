import type { Metadata } from "next";
import { WatchTest } from "@/components/watch/WatchTest";

export const metadata: Metadata = { title: "Try Color Watch" };

export default function WatchTestPage() {
  return (
    <div className="wrap stage">
      <h1>Try Color Watch</h1>
      <p>Turn on Color Watch, then set the starting color. The liquid fades from blue to colorless in 15 seconds, and the tone rises as it changes. You can also open this page on a laptop and point a phone at the beaker.</p>
      <WatchTest />
    </div>
  );
}
