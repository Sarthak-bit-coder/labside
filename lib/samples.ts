import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Guide } from "./guide/schema";

// Read while the site is being built, so the samples work with no AI and no network.
export type Sample = { id: string; name: string; info: string; colors: string[]; handout: string; guide: Guide };

const LIST = [
  { id: "vitamin-c", name: "Vitamin C test", info: "Blue-black disappears. Best one for trying Color Watch.", colors: ["#1b2348", "#8088a0", "#eef3f1"] },
  { id: "red-cabbage", name: "Red cabbage pH indicator", info: "Several color changes with household liquids.", colors: ["#c9355b", "#6d3f98", "#2f7f86"] },
  { id: "osmosis", name: "Osmosis in potato slices", info: "Measuring and waiting, with no color change.", colors: ["#efe3b4"] },
];

const read = (file: string) => readFileSync(join(process.cwd(), "samples", file), "utf8");

export const loadSamples = (): Sample[] =>
  LIST.map((s) => ({ ...s, handout: read(`${s.id}.txt`), guide: Guide.parse(JSON.parse(read(`${s.id}.json`))) }));
