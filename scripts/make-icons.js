// Renders the brand favicon and touch icon from the real Inter Tight font.
// Brand rule: the mark is type, never a drawing — so render text, don't trace it.
// Run after changing the monogram: node scripts/make-icons.js
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = readFileSync(
  "node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2"
).toString("base64");

const icons = [
  { file: "src/icons/favicon-32.png", size: 32, text: "MP" },
  { file: "src/icons/apple-touch-icon.png", size: 180, text: "MP" },
];

const browser = await chromium.launch();
for (const { file, size, text } of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`
    <style>
      @font-face { font-family: "Inter Tight"; src: url(data:font/woff2;base64,${font}); }
      html, body { margin: 0; }
      body {
        inline-size: ${size}px; block-size: ${size}px;
        display: grid; place-items: center;
        background: #16181b; color: #faf9f7;
        font: 600 ${Math.round(size * 0.42)}px/1 "Inter Tight";
        letter-spacing: -0.04em;
      }
    </style>
    <div>${text}</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
  console.log(`wrote ${file}`);
}
await browser.close();
