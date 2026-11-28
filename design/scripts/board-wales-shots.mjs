// Package 18 (v3-wales.md sections 1 and 2): shoot the board picker and the All Wales board at
// 1280 by 800 by headless Playwright. Until model/board/boards/wales/ is built, MODELS may name a
// folder holding a stand-in boards.json and board-model.<id>.json files; the page is then served
// those in place of public/ (nothing is written there).
//
//   BASE=http://localhost:4718 OUT=design/shots-build/v3-a2/18 MODELS=/path/to/out node design/scripts/board-wales-shots.mjs
import { createRequire } from "module";
import { existsSync, mkdirSync, readFileSync } from "fs";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("playwright");

const base = process.env.BASE ?? "http://localhost:4718";
const out = process.env.OUT ?? "design/shots-build/v3-a2/18";
const models = process.env.MODELS ?? "";
mkdirSync(out, { recursive: true });

export async function openPage(opts = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: opts.reduced ? "reduce" : "no-preference" });
  if (models) {
    await ctx.route(/\/(boards\.json|board-model(\.[a-z0-9-]+)?\.json)(\?.*)?$/, (route) => {
      const file = new URL(route.request().url()).pathname.split("/").pop();
      const path = `${models}/${file}`;
      if (!existsSync(path)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: readFileSync(path) });
    });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { browser, page, errors };
}

if (process.argv[1]?.endsWith("board-wales-shots.mjs")) {
  const { browser, page, errors } = await openPage();
  await page.goto(base + "/#/bwrdd");
  await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/01-picker.png` });
  const tabs = page.locator("[data-testid^=bw-board-]");
  if ((await tabs.count()) > 1) {
    await tabs.nth(1).click();
    await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/02-picker-region.png` });
    await tabs.nth(0).click();
    await page.waitForTimeout(900);
  }
  await page.getByTestId("bw-go").click();
  await page.getByTestId("bw-clock").waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/03-board.png` });
  const chip = page.locator("[data-testid^=bw-group-]").first();
  if (await chip.count()) {
    await chip.click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/04-group.png` });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/05-back.png` });
  }
  console.log(JSON.stringify({ errors }));
  await browser.close();
}
