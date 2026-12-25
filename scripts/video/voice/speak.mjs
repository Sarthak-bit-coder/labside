// Reads each line of narration.txt aloud with Kokoro, a free AI voice that runs on this computer.
// Usage: node scripts/video/voice/speak.mjs              uses the voice below
//        node scripts/video/voice/speak.mjs am_michael   uses another Kokoro voice
import { readFileSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";

const voice = process.argv[2] ?? "af_heart";
const folder = process.argv[3] ?? "submission/video/raw";
const speaker = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
const lines = readFileSync("submission/video/narration.txt", "utf8").trim().split(/\r?\n/);
for (const [i, line] of lines.entries()) {
  // "LabSide" is spoken as two words. The captions keep the real spelling.
  const audio = await speaker.generate(line.replaceAll("LabSide", "Lab Side"), { voice });
  await audio.save(`${folder}/computer-${String(i + 1).padStart(2, "0")}.wav`);
}
console.log(`${lines.length} lines read by ${voice}`);
