// Renders the title card, the illustration and the end card with Blender, as numbered pictures.
// Usage: node scripts/video/cards.mjs            all three
//        node scripts/video/cards.mjs title      only one
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const FRAMES = { title: 120, illustration: 180, end: 150 };

// The Microsoft Store version of Blender starts through this small launcher.
const store = join(homedir(), "AppData/Local/Microsoft/WindowsApps/BlenderFoundation.Blender4.2LTS_ppwjx1n5r4v9t/blender-launcher.exe");
const blender = readdirSync(join(store, "../..")).includes("BlenderFoundation.Blender4.2LTS_ppwjx1n5r4v9t") ? store : "blender";

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FRAMES);
for (const card of wanted) {
  rmSync(`submission/video/raw/${card}`, { recursive: true, force: true }); // so old pictures can't hide a failure
  execFileSync(blender, ["-b", "--python-exit-code", "1", "-P", `scripts/video/blender/${card}.py`]);
  const last = `submission/video/raw/${card}/${String(FRAMES[card]).padStart(4, "0")}.png`;
  if (!existsSync(last)) throw new Error(`Blender did not finish the ${card} card.`);
  console.log(`${card}: ${FRAMES[card]} pictures`);
}
