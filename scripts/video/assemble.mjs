// Joins the cards, footage, narration, tone and captions into submission/video/labside-demo.mp4.
// Shot lengths follow the narration, so a new recording changes the timing by itself.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spokenCues, srt } from "./captions.mjs";
import { drawLabels } from "./labels.mjs";
import { makeTone, saveWatchTone, wav } from "./tone.mjs";

const OUT = "submission/video";
const RAW = `${OUT}/raw`;
const FADE = 0.3;
const LOUDNESS = -16;

// winget adds ffmpeg to PATH only for new terminals, so look in its folder too.
function tool(name) {
  const packages = join(homedir(), "AppData/Local/Microsoft/WinGet/Packages");
  const folder = existsSync(packages) && readdirSync(packages).find((f) => f.startsWith("Gyan.FFmpeg"));
  const build = folder && readdirSync(join(packages, folder)).find((f) => f.startsWith("ffmpeg-"));
  return build ? join(packages, folder, build, "bin", `${name}.exe`) : name;
}
const run = (name, args) => execFileSync(tool(name), args, { encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "pipe"] });
const ffmpeg = (...args) => run("ffmpeg", ["-v", "error", "-y", ...args]);
const lengthOf = (file) => Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));
const marks = (shot) => JSON.parse(readFileSync(`${RAW}/shot-${shot}.json`, "utf8"));

// 1. Narration. Your own raw/vo-01.wav is used when it exists, and the computer voice when it does not.
const lines = readFileSync(`${OUT}/narration.txt`, "utf8").trim().split(/\r?\n/);
let computerVoice = false;
const voices = lines.map((text, i) => {
  const number = String(i + 1).padStart(2, "0");
  const own = existsSync(`${RAW}/vo-${number}.wav`);
  computerVoice ||= !own;
  const file = `${RAW}/voice-${number}.wav`;
  const trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05";
  ffmpeg("-i", own ? `${RAW}/vo-${number}.wav` : `${RAW}/computer-${number}.wav`,
    "-af", `highpass=f=80,${own ? "afftdn=nr=10," : ""}${trim},areverse,${trim},areverse,loudnorm=I=${LOUDNESS}:TP=-2`, "-ar", "48000", "-ac", "1", file);
  return { text, file, seconds: lengthOf(file) };
});
const [v1, v2, v3, v4, v5, v6, v7, v8] = voices;

// 2. The plan. `parts` are [first second, length] in the footage. `at` is when a line starts in its shot.
const [m1, m2, m3, m4, m5, m6, m7] = [1, 2, 3, 4, 5, 6, 7].map(marks);
const firstHalf = 0.6 + v1.seconds + 0.5;
const watchFrom = Math.max(m5.start, m5["tone starts"] - v6.seconds - 1);
const LABEL = { edited: "Edited on purpose: 20 mL → 200 mL", watch: "Built-in animation, not a real camera", illustration: "Illustration" };
const UPPER = "{\\an8}"; // burned-in captions move up where they would cover something
const RIGHT = "{\\an6}"; // the empty middle right of the Color Watch page
const shots = [
  { cards: "title", seconds: 4, notes: [[0.3, 3.7, ["[LabSide: Run the lab yourself,", "one step at a time]"]]] },
  { shot: 1, parts: [[m1.start + 0.5, firstHalf], [m1["LabSide side"] - 0.1, v2.seconds + 1]], says: [[v1, 0.6], [v2, firstHalf + 0.3]], zoom: { amount: 0.1, x: 0.12, y: 0.2, from: 1, to: firstHalf } },
  { shot: 2, parts: [[m2.start + 2.5, v3.seconds + 1.4]], says: [[v3, 0.6]] },
  { shot: 3, parts: [[m3.start + 0.5, v4.seconds + 3]], says: [[v4, 2.3]], label: "edited", zoom: { amount: 0.15, x: 0.12, y: 0.3, from: 0.4 }, notes: [[0.3, 2.2, [`[${LABEL.edited}]`]]] },
  { shot: 4, parts: [[m4.start + 1, Math.max(m4["step 4"] - m4.start + 1.5, v5.seconds + 1.5)]], says: [[v5, 0.6]], place: UPPER },
  { cards: "illustration", seconds: 6, label: "illustration", notes: [[0.3, 5.7, ["[Illustration: as a color fades,", "a tone rises]"]]] },
  { shot: 5, parts: [[watchFrom, m5["change detected"] + 2.6 - watchFrom]], says: [[v6, 0.5]], label: "watch", place: RIGHT,
    notes: [
      [m5["tone starts"] - watchFrom + 0.2, m5["change detected"] - watchFrom - 0.1, [`[${LABEL.watch}]`, "[Tone rises]"]],
      [m5["change detected"] - watchFrom, m5["change detected"] - watchFrom + 2.2, ["[Three beeps]", "[On screen: Change detected]"]],
    ] },
  { shot: 6, parts: [[m6.start + 0.6, v7.seconds + 1.4]], says: [[v7, 0.7]] },
  { shot: 7, parts: [[m7.start, v8.seconds + 1.2]], says: [[v8, 0.5]] },
  { cards: "end", seconds: 5, label: computerVoice ? "credit" : undefined, notes: [
    [0.3, 2, ["[labside.vercel.app", "github.com/Sarthak-bit-coder/labside]"]],
    [2, computerVoice ? 3.8 : 5, ["[Free, no accounts, runs in your browser.", "Built for AI for Humanity 2026.]"]],
    ...(computerVoice ? [[3.8, 5, ["[Narration: computer voice]"]]] : []),
  ] },
];

let clock = 0;
for (const s of shots) {
  s.seconds ??= s.parts.reduce((sum, [, length]) => sum + length, 0);
  s.seconds = Math.round(s.seconds * 30) / 30; // whole frames
  s.start = clock;
  clock += s.seconds - FADE;
}
const total = clock + FADE;
if (total >= 120) throw new Error(`The video would be ${total.toFixed(1)} seconds. It must stay under 120.`);

// 3. Picture, one shot at a time.
await drawLabels({ edited: { text: LABEL.edited }, watch: { text: LABEL.watch }, illustration: { text: LABEL.illustration }, credit: { text: "Narration: computer voice", left: 231, top: 838 } }, RAW);
shots.forEach((s, i) => {
  const input = s.cards ? ["-framerate", "30", "-i", `${RAW}/${s.cards}/%04d.png`] : ["-i", `${RAW}/shot-${s.shot}.webm`];
  const steps = [];
  if (s.cards) steps.push("[0:v]null[joined]");
  else {
    steps.push(`[0:v]fps=30,split=${s.parts.length}${s.parts.map((_, n) => `[in${n}]`).join("")}`);
    // A shot that is shorter than its narration holds on its last picture.
    s.parts.forEach(([from, length], n) => steps.push(`[in${n}]trim=start=${from},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=60,trim=duration=${length},setpts=PTS-STARTPTS[p${n}]`));
    steps.push(`${s.parts.map((_, n) => `[p${n}]`).join("")}concat=n=${s.parts.length}[joined]`);
  }
  let last = "joined";
  if (s.zoom) {
    const { amount, x, y, from, to = s.seconds } = s.zoom;
    const ease = (t) => `(${t})*(${t})*(3-2*(${t}))`;
    const rise = `clip((on/30-${from})/1.5,0,1)`;
    const fall = `clip((${to}-on/30)/1.2,0,1)`;
    // Twice the size first, so the slow zoom does not wobble.
    steps.push(`[${last}]scale=3840:2160,zoompan=z='1+${amount}*${ease(rise)}*${ease(fall)}':x='(iw-iw/zoom)*${x}':y='(ih-ih/zoom)*${y}':d=1:s=1920x1080:fps=30[zoomed]`);
    last = "zoomed";
  }
  if (s.label) { steps.push(`[${last}][1:v]overlay[labeled]`); last = "labeled"; }
  ffmpeg(...input, ...(s.label ? ["-i", `${RAW}/${s.label}.png`] : []), "-filter_complex", steps.join(";"), "-map", `[${last}]`, "-t", String(s.seconds),
    "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", `${RAW}/part-${i}.mp4`);
});

// 4. Sound: the voice, the logged tone in shot 5, and a quiet copy of the same rise for the illustration.
saveWatchTone();
const watch = shots.find((s) => s.shot === 5);
const drawing = shots.find((s) => s.cards === "illustration");
const rise = Array.from({ length: 56 }, (_, i) => ({ at: 0.3 + i / 10, percent: (i / 55) * 100 }));
writeFileSync(`${RAW}/illustration-tone.wav`, wav(makeTone(rise, drawing.seconds)));
const sounds = shots.flatMap((s) => (s.says ?? []).map(([voice, at]) => ({ file: voice.file, at: s.start + at, change: "anull" })));
const voiceEnd = watch.says[0][1] + v6.seconds;
sounds.push(
  { file: `${RAW}/tone.wav`, at: watch.start, change: `atrim=start=${watchFrom}:duration=${watch.seconds},asetpts=PTS-STARTPTS,volume='if(lt(t,${voiceEnd}),0.35,1)':eval=frame,afade=t=out:st=${watch.seconds - 0.5}:d=0.5` },
  { file: `${RAW}/illustration-tone.wav`, at: drawing.start, change: `volume=0.5,afade=t=out:st=${drawing.seconds - 0.7}:d=0.6` },
);
ffmpeg(...sounds.flatMap((s) => ["-i", s.file]), "-filter_complex",
  `${sounds.map((s, i) => `[${i}:a]${s.change},adelay=${Math.round(s.at * 1000)}:all=1[a${i}]`).join(";")};${sounds.map((_, i) => `[a${i}]`).join("")}amix=inputs=${sounds.length}:normalize=0,apad,atrim=duration=${total}[mix]`,
  "-map", "[mix]", "-ar", "48000", "-ac", "2", `${RAW}/mix.wav`);
const measured = execFileSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/c", `"${tool("ffmpeg")}" -hide_banner -nostats -i ${RAW}/mix.wav -af ebur128 -f null - 2>&1`], { encoding: "utf8", windowsVerbatimArguments: true });
const gain = LOUDNESS - Number(measured.slice(measured.lastIndexOf("Summary")).match(/I:\s+(-?[\d.]+) LUFS/)[1]);

// 5. Captions.
const cues = shots.flatMap((s) => [
  ...(s.says ?? []).flatMap(([voice, at]) => spokenCues(voice.text, s.start + at, voice.seconds)),
  ...(s.notes ?? []).map(([from, to, text]) => ({ from: s.start + from, to: s.start + to, lines: text })),
].map((cue) => ({ ...cue, place: s.place }))).sort((a, b) => a.from - b.from);
writeFileSync(`${OUT}/labside-demo.en.srt`, srt(cues));
writeFileSync(`${RAW}/burned.srt`, srt(cues, true));

// 6. Join everything, with a short crossfade between shots.
const joins = shots.slice(1).map((s, i) => `[${i ? `x${i}` : "0:v"}][${i + 1}:v]xfade=duration=${FADE}:offset=${s.start.toFixed(4)}[x${i + 1}]`);
const parts = shots.flatMap((_, i) => ["-i", `${RAW}/part-${i}.mp4`]);
const finish = ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart"];
ffmpeg(...parts, "-i", `${RAW}/mix.wav`, "-filter_complex", `${joins.join(";")};[${shots.length}:a]volume=${gain}dB,alimiter=limit=0.84:level=false[sound]`,
  "-map", `[x${shots.length - 1}]`, "-map", "[sound]", ...finish, "-c:a", "aac", "-b:a", "192k", "-t", String(total), `${OUT}/labside-demo.mp4`);
ffmpeg("-i", `${OUT}/labside-demo.mp4`, "-vf", `subtitles=${RAW}/burned.srt:force_style='FontName=Segoe UI Semibold,FontSize=13,BorderStyle=3,Outline=3,Shadow=0,OutlineColour=&H003A2612,BackColour=&H003A2612,MarginV=12'`,
  ...finish, "-c:a", "copy", `${OUT}/labside-demo-captioned.mp4`);
writeFileSync(`${RAW}/timeline.json`, JSON.stringify(shots.map((s) => ({ shot: s.shot ?? s.cards, start: s.start, seconds: s.seconds })), null, 1));
console.log(`labside-demo.mp4: ${total.toFixed(1)} seconds. Narration: ${computerVoice ? "computer voice" : "your recording"}.`);
