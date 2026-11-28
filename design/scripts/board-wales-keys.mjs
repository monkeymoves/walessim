// Package 18 (v3-wales.md section 5): play a whole All Wales game at 1280 by 800 by keyboard only,
// at the default speed. Tab and Shift+Tab move the focus, Enter presses, Escape closes; nothing is
// clicked. The script reads the page only to know where the focus is and what the outline marks.
// When the game waits, the top strip's "Waiting for you" chip takes the focus to the target (as a
// keyboard player would use it), and Tab reaches its button. Every two years it builds through the group strip: a chip, the group's council furthest behind,
// Build here, the first project it can afford. At each held moment and each year it checks the
// density rules on the live page: no two Wales zoom marks overlap, every chip is 24 px or more.
//
//   BASE=http://localhost:4718 OUT=design/shots-build/v3-a2/18/keys [MODELS=/path] node design/scripts/board-wales-keys.mjs
//
// Prints one JSON line: the end reached, keys pressed, builds, held moments, faults, console errors.
import { mkdirSync } from "fs";
import { openPage } from "./board-wales-shots.mjs";

const base = process.env.BASE ?? "http://localhost:4718";
const out = process.env.OUT ?? "design/shots-build/v3-a2/18/keys";
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openPage();
const wait = (ms) => page.waitForTimeout(ms);
let keys = 0, built = 0, shot = 0;
const faults = [], held = [];
/** The last keys pressed and where the focus was, to say how a fault came about. */
const trail = [];
const press = async (k) => {
  keys++;
  const at = await page.evaluate(() => { const a = document.activeElement; return `${location.hash} ${a?.tagName}.${a?.className ?? ""}[${a?.getAttribute("data-testid") ?? ""}] ${(a?.textContent ?? "").trim().slice(0, 24)}`; });
  trail.push(`${k} on ${at}`);
  if (trail.length > 30) trail.shift();
  await page.keyboard.press(k);
};

/** True when the focused element matches `sel`. */
const focused = (sel) => page.evaluate((s) => { const a = document.activeElement; return !!a && a.matches(s); }, sel);
/** Tab (or Shift+Tab) until the focus is on `sel`; false if it never gets there. */
async function tabTo(sel, max = 260) {
  for (let i = 0; i < max; i++) {
    if (await focused(sel)) return true;
    await press(i < max / 2 ? "Tab" : "Shift+Tab");
  }
  return focused(sel);
}

const read = () => page.evaluate(() => {
  const drawn = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const ring = document.querySelector('[data-testid="bw-needs"]');
  const marks = [...document.querySelectorAll(".bw-wmark")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, e.getAttribute("data-council")]; });
  const overlaps = [];
  for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
    const a = marks[i], b = marks[j];
    if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) overlaps.push(`${a[4]}/${b[4]}`);
  }
  const small = [...document.querySelectorAll(".bw-group-chip")].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length;
  return {
    year: document.querySelector('[data-testid="bw-year"]')?.textContent?.trim() ?? "",
    on: ring?.getAttribute("data-needs-on") ?? null,
    ended: !!document.querySelector('[data-testid="bw-end"]'),
    guide: !!document.querySelector('[data-testid="bw-guide"]') && drawn(document.querySelector('[data-testid="bw-guide"]')),
    lesson: !!document.querySelector('[data-testid="bw-clock-lesson"]') && drawn(document.querySelector('[data-testid="bw-clock-lesson"]')),
    marks: marks.length, overlaps, small,
    waiting: [...document.querySelectorAll("[data-testid^=bw-group-wait-]")].map((e) => e.getAttribute("data-testid").slice(14)),
  };
});
const yearOf = (s) => Number(String(s).replace(/\D/g, "").slice(0, 4)) || 0;

await page.goto(base + "/#/bwrdd");
await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
await wait(1200);
// the picker: All Wales is chosen; Start by keyboard
if (!(await tabTo("[data-testid=bw-go]"))) faults.push("start: could not reach Start");
await press("Enter");
await page.getByTestId("bw-clock").waitFor({ timeout: 30000 });
await wait(800);
await page.screenshot({ path: `${out}/00-board.png` });
const t0 = Date.now();

/** Build through the group strip by keyboard. */
async function build(groupIndex) {
  // a keyboard player pauses with Space to build, and plays on with Space after
  const running = await page.evaluate(() => /pause|oedi/i.test(document.querySelector("[data-testid=bw-play]")?.textContent ?? ""));
  if (running) { await press(" "); await wait(200); }
  try { return await buildNow(groupIndex); } finally {
    if (running && !(await page.evaluate(() => !!document.querySelector('[data-testid="bw-needs"]')))) await press(" ");
  }
}

async function buildNow(groupIndex) {
  const chips = await page.locator("[data-testid^=bw-group-]:not([data-testid^=bw-group-wait])").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")).filter((id) => id !== "bw-group-back"));
  if (!chips.length) return false;
  const chip = chips[groupIndex % chips.length];
  if (!(await tabTo(`[data-testid=${chip}]`))) return false;
  await press("Enter");
  await wait(600);
  if (!(await tabTo(".bw-league-row", 40))) return false;
  await press("Enter");
  await wait(500);
  if (!(await tabTo("[data-testid=bw-build-here]:not([disabled])", 60))) { await press("Escape"); await press("Escape"); return false; }
  await press("Enter");
  await wait(500);
  let ok = false;
  for (let k = 0; k < 6 && !ok; k++) {
    if (!(await tabTo("li.bw-ticket:not(.upgrade):not(.locked) [data-testid^=bw-opt-]", 90))) break;
    for (let skip = 0; skip < k; skip++) await press("Tab");
    if (!(await focused("[data-testid^=bw-opt-]"))) continue;
    await press("Enter");
    await wait(250);
    if (await tabTo("[data-testid=bw-build-it]:not([disabled])", 40)) { await press("Enter"); ok = true; built++; }
  }
  await wait(300);
  for (let i = 0; i < 3; i++) await press("Escape");
  if (groupIndex % 2 === 0) {
    await page.screenshot({ path: `${out}/${String(++shot).padStart(2, "0")}-built.png` });
  }
  return ok;
}

let lastBuildYear = 0, lastYearChecked = 0, group = 0;
for (let i = 0; i < 4000; i++) {
  const s = await read();
  if (s.ended) break;
  const y = yearOf(s.year);
  if (!y) {
    // no year on screen and no end screen: say what is there and stop
    await page.screenshot({ path: `${out}/98-no-year.png` });
    faults.push({ noYear: (await page.locator("body").innerText()).slice(0, 120), trail: [...trail] });
    break;
  }
  if (s.overlaps.length) faults.push({ year: y, overlaps: s.overlaps });
  if (s.small) faults.push({ year: y, smallChips: s.small });
  if (y !== lastYearChecked) {
    lastYearChecked = y;
    console.error(`year ${y}: keys ${keys}, built ${built}, held ${held.length}, faults ${faults.length}`);
    if (y % 4 === 1) await page.screenshot({ path: `${out}/${String(++shot).padStart(2, "0")}-${y}.png` });
  }
  if (s.guide) { if (await tabTo("[data-testid=bw-guide] button", 80)) await press("Enter"); continue; }
  if (s.lesson) { if (await tabTo("[data-testid=bw-clock-lesson] button", 80)) await press("Enter"); continue; }
  if (s.on) {
    held.push({ year: y, on: s.on, waiting: s.waiting });
    if (held.length % 6 === 1) await page.screenshot({ path: `${out}/${String(++shot).padStart(2, "0")}-${y}-${s.on}.png` });
    const sel = {
      answers: '[data-needs="answers"] button:not([disabled]), [data-needs="deals"] button:not([disabled]), [data-needs="visit-offer"] [data-testid=bw-stop-on]',
      carryOn: '[data-needs="carry-on"]', play: '[data-needs="play"]', next: '[data-needs="next"]', close: "[data-needs-close] .btn-close",
    }[s.on];
    if (s.on === "visit") { await press("Escape"); await wait(300); continue; }
    // the top strip's chip takes the focus to what the game waits for; then on to its button
    if (!(await focused(sel ?? "x")) && (await tabTo("[data-testid=bw-needs-chip]", 80))) { await press("Enter"); await wait(150); }
    if (!sel || !(await tabTo(sel, 80))) { faults.push({ year: y, stuck: s.on }); await press("Escape"); continue; }
    await press("Enter");
    await wait(250);
    continue;
  }
  if (y >= 2027 && y - lastBuildYear >= 2) {
    lastBuildYear = y;
    await build(group++);
    continue;
  }
  await wait(250);
}
await wait(2500);
await page.screenshot({ path: `${out}/99-end.png` });
const end = await read();
console.log(JSON.stringify({ ended: end.ended, seconds: Math.round((Date.now() - t0) / 1000), keys, built, held: held.length, faults: faults.slice(0, 20), faultCount: faults.length, errors: errors.slice(0, 10) }));
await browser.close();
