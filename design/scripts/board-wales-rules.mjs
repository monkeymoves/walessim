// Package 18: a game on changed rules, shown plainly. Opens #/bwrdd with ?boardrules= (the rule
// book's link for changed board rules), shoots the start's note, starts a game, and checks the top
// strip's mark and that the game plays on the changed value (the purse limit in the coin counter),
// then puts the rules back from the start. 1280 by 800, headless.
//
//   BASE=http://localhost:4718 OUT=design/shots-build/v3-a2/18/rules [MODELS=/path] node design/scripts/board-wales-rules.mjs
import { mkdirSync } from "fs";
import { openPage } from "./board-wales-shots.mjs";

const base = process.env.BASE ?? "http://localhost:4718";
const out = process.env.OUT ?? "design/shots-build/v3-a2/18/rules";
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openPage();
const checks = {};
await page.goto(base + "/?boardrules=B1.purse_max:16#/bwrdd");
await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
await page.waitForTimeout(1200);
checks.startNote = await page.getByTestId("bw-rules-start").isVisible();
await page.screenshot({ path: `${out}/01-start-note.png` });
await page.getByTestId("bw-go").click();
await page.getByTestId("bw-clock").waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
checks.stripMark = await page.getByTestId("bw-rules-mark").isVisible();
checks.purse = (await page.getByTestId("bw-purse").textContent())?.trim();
await page.getByTestId("bw-rules-mark").focus();
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/02-strip-mark.png` });
// back to the start: the saved game says its rules changed; put the rules back
// home and back in the same visit (a reload would drop rules that came only from the link)
await page.evaluate(() => { location.hash = "#/"; });
await page.waitForTimeout(600);
await page.evaluate(() => { location.hash = "#/bwrdd"; });
await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
checks.resumeNote = await page.getByTestId("bw-resume-rules").isVisible().catch(() => false);
await page.getByTestId("bw-rules-reset").click();
await page.waitForTimeout(300);
checks.noteGone = !(await page.getByTestId("bw-rules-start").isVisible().catch(() => false));
await page.screenshot({ path: `${out}/03-reset.png` });
console.log(JSON.stringify({ checks, errors }));
await browser.close();
