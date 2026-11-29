// The share image (public/share.jpg, named by the og:image tag in index.html): a real screenshot of
// the title screen at 1200x630, its paper map and time strip, with the ways in, the credits and the
// language toggle hidden. It shows no figures, so it needs no source. Re-run after the title or the
// map changes. Usage: npm run build, serve dist, then BASE=http://localhost:4185 node design/scripts/share-image.mjs
import { createRequire } from "module";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("playwright");
const base = process.env.BASE ?? "http://localhost:4185";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith("etifeddiaeth.")) localStorage.removeItem(k); } catch { /* storage blocked */ }
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = `.title-ways, .title-honest, .title-lang, .title-foot, .title-phone { display: none !important; }
      .title-sheet { align-self: center !important; margin: 0 0 0 48px !important; width: 560px !important; padding: 30px 36px 34px !important; animation: none !important; }
      .title .title-map { animation: none !important; }
      .title-line { margin-bottom: 18px !important; }
      .title-hook { margin-bottom: 0 !important; }`;
    document.head.appendChild(s);
  });
});
const page = await ctx.newPage();
await page.goto(`${base}/#/`);
await page.waitForSelector(".title-map canvas");
await page.waitForTimeout(2500);
await page.screenshot({ path: "public/share.jpg", type: "jpeg", quality: 86 });
await browser.close();
console.log("wrote public/share.jpg");
