// Draws the on-screen labels as see-through pictures, in the site's own typeface and colors.
import { readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const MEDIA = "out/_next/static/media";

/** labels: { fileName: { text, corner: true } or { text, left, top } } */
export async function drawLabels(labels, folder) {
  const faces = readdirSync(MEDIA).filter((f) => f.includes(".p.") && f.endsWith(".woff2"))
    .map((f, i) => `@font-face { font-family: Site${i}; src: url("${pathToFileURL(resolve(MEDIA, f)).href}"); }`).join("");
  // Site0 is the bold file and Site1 the regular one. If a new build swaps them, swap these names.
  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [name, { text, left, top }] of Object.entries(labels)) {
    const plain = left !== undefined;
    const style = plain
      ? `left:${left}px; top:${top}px; color:#12263a; font-size:42px; font-family:Site1;`
      : "right:40px; top:28px; background:#12263a; color:#fff; border:3px solid #fff; border-radius:10px; padding:10px 26px; font-size:36px;";
    const html = `${folder}/label.html`;
    writeFileSync(html, `<meta charset="utf-8"><style>${faces} body { margin:0; background:transparent; } div { position:absolute; font-family:Site0; ${style} }</style><div>${text}</div>`);
    await page.goto(pathToFileURL(resolve(html)).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${folder}/${name}.png`, omitBackground: true });
  }
  await browser.close();
}
