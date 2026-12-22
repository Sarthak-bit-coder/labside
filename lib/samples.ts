import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Guide } from "./guide/schema";

// Read while the site is being built, so the samples work with no AI and no network.
export type Sample = { id: string; name: string; info: string; handout: string; guide: Guide };

const LIST = [
  { id: "vitamin-c", name: "Vitamin C test", info: "Blue-black disappears. Best one for trying Color Watch." },
  { id: "red-cabbage", name: "Red cabbage pH indicator", info: "Several color changes with household liquids." },
  { id: "osmosis", name: "Osmosis in potato slices", info: "Measuring and waiting, with no color change." },
];

const read = (file: string) => readFileSync(join(process.cwd(), "samples", file), "utf8");

export const loadSamples = (): Sample[] =>
  LIST.map((s) => ({ ...s, handout: read(`${s.id}.txt`), guide: Guide.parse(JSON.parse(read(`${s.id}.json`))) }));
