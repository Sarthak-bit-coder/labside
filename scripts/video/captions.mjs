// Turns timed text into captions: at most two lines of 42 letters each.
const WIDTH = 42;

/** Splits words into lines of at most 42 letters. */
function wrap(text) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (longer.length <= WIDTH) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Splits a sentence into captions of about the same length, so none flashes by. */
function blocksOf(sentence) {
  const count = Math.ceil(wrap(sentence).length / 2);
  const blocks = Array.from({ length: count }, () => "");
  let n = 0;
  for (const word of sentence.split(" ")) {
    if (n < count - 1 && blocks[n].length >= sentence.length / count) n++;
    blocks[n] = `${blocks[n]} ${word}`.trim();
  }
  return blocks.map(wrap);
}

/** Spreads one spoken line over the seconds it takes. The last caption stays a moment longer. */
export function spokenCues(text, start, seconds) {
  const blocks = text.match(/[^.?!]+[.?!]+/g).flatMap((sentence) => blocksOf(sentence.trim()));
  const letters = blocks.flat().join("").length;
  let at = start;
  return blocks.map((lines, i) => {
    const from = at;
    at += (lines.join("").length / letters) * seconds;
    return { from, to: i === blocks.length - 1 ? at + 0.4 : at, lines };
  });
}

const stamp = (seconds) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace(".", ",");

/** `place` is an optional position code, used only for the captions burned into the picture. */
export function srt(cues, withPlaces = false) {
  for (const { lines } of cues) {
    if (lines.length > 2 || lines.some((l) => l.length > WIDTH)) throw new Error(`Caption too long: ${lines.join(" / ")}`);
  }
  return cues.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${withPlaces ? (c.place ?? "") : ""}${c.lines.join("\n")}\n`).join("\n");
}
