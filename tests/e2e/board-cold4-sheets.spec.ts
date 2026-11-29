// Cold playtest 11 (docs/design/playtest-11-board-cold.md), the sheets, visits and map part, on All
// Wales at 1280 x 800 and 1440 x 900:
// - must fix 1: a visit's Choose stays in view, and once a choice is picked the needs-you outline
//   moves from the choices onto Choose; should fix 6: each choice says how it can go before it;
// - must fix 3: the laws sheet keeps Close in view as it scrolls, and Pass asks once with the count
//   and people share after, with a way back;
// - must fix 5 (the stamp): the grade stamp never sits over the line under it;
// - must fix 11: the wheel over the map never scrolls the page, nothing shifts the board, and the map
//   is never a cropped frame of plain sea mid zoom;
// - should fix 4: each figure in the region list says what it is.
import { expect, test, type Page } from "@playwright/test";

import { runOn, showAllBuilds } from "./board-play";
import { freshBoard } from "./board-fresh";
import { firstElection, resumeBoard } from "./board-saved";

type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const STOPS = { warning: false, keystone: false, tier_open: false, tipping: false, visit: true, chapter: false, deal_due: false, purse_full: false, finished: false, year: false };

/** All Wales, step by step, only the visit stop on, started. */
async function fresh(page: Page): Promise<void> {
  await freshBoard(page, { board: "wales", prefs: { stepByStep: true, stops: STOPS }, go: "clock" });
}

/** The same, resumed just after a won first election: laws are open and visits may be offered. */
async function pastFirstElection(page: Page): Promise<void> {
  await resumeBoard(page, firstElection(false), { prefs: { stepByStep: true, stops: STOPS } });
}

/** Nothing has moved the page or the board: no scroll on the page, the board or its stage. */
async function unmoved(page: Page): Promise<void> {
  const s = await page.evaluate(() => ({
    page: scrollY,
    tall: document.documentElement.scrollHeight - innerHeight,
    board: document.querySelector(".bw-board")!.scrollTop,
    stage: document.querySelector(".bw-stage")!.scrollTop,
  }));
  expect(s).toEqual({ page: 0, tall: 0, board: 0, stage: 0 });
}

/** Build in Blaenau Gwent something that offers Ebbw Vale, then go to the visit. */
async function openVisit(page: Page): Promise<void> {
  await page.locator(".bw-league-row", { hasText: "Blaenau Gwent" }).click();
  await page.getByTestId("bw-build-here").click();
  const tickets = page.locator("[data-testid=bw-build] [data-testid^=bw-opt-]");
  await showAllBuilds(page);
  for (let i = 0; i < (await tickets.count()); i++) {
    await tickets.nth(i).click();
    const build = page.locator('[data-testid="bw-build-it"]:not([disabled])');
    if (!(await build.count())) continue;
    await build.first().click();
    const ask = page.getByTestId("bw-council-visit");
    for (let k = 0; k < 8 && !(await page.getByTestId("bp-visit").count()); k++) {
      if (await page.getByTestId("bw-stop-visit").count()) await page.getByTestId("bw-stop-visit").click();
      else if ((await ask.count()) && (await ask.isEnabled())) await ask.click();
      else if (await page.getByTestId("bw-stop-on").count()) await page.getByTestId("bw-stop-on").first().click();
      else await runOn(page);
    }
    if (await page.getByTestId("bp-visit").count()) return;
    await page.locator(".bw-league-row", { hasText: "Blaenau Gwent" }).click().catch(() => undefined);
    await page.getByTestId("bw-build-here").click().catch(() => undefined);
  }
  throw new Error("no visit offered");
}

const inView = async (page: Page, testId: string): Promise<boolean> => {
  const b = (await page.getByTestId(testId).boundingBox())!;
  const vp = page.viewportSize()!;
  // inside the window and not under the time line (the visit sheet's own box)
  const sheet = (await page.locator(".bp-sheet").boundingBox())!;
  return b.y >= sheet.y && b.y + b.height <= Math.min(vp.height, sheet.y + sheet.height) + 0.5;
};

for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  test(`a visit keeps Choose in view, says the odds and moves the outline at ${vp.width} x ${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await pastFirstElection(page);
    await openVisit(page);
    await expect(page.getByTestId("bp-light")).toBeVisible();
    // the odds of every choice, before it is made, and no "you will see"
    const odds = page.getByTestId("bp-odds");
    expect(await odds.count()).toBe(await page.locator("[data-testid^=bp-opt-]").count());
    for (const line of await odds.allTextContents()) expect(line).toMatch(/goes (badly|OK|well|very well)/);
    await expect(page.getByTestId("bp-visit")).not.toContainText("You will see when you choose");
    // before a pick the outline is on the choices
    await expect(page.getByTestId("bw-needs")).toBeVisible();
    await expect(page.locator('[data-needs="visit"]')).toHaveCount(1);
    await expect(page.locator(".bp-options")).toHaveAttribute("data-needs", "visit");
    expect(await inView(page, "bp-choose")).toBe(true);
    // the last choice, scrolled to: Choose is still in view
    await page.locator("[data-testid^=bp-opt-]").last().click();
    expect(await inView(page, "bp-choose")).toBe(true);
    // the outline follows the pick onto Choose
    await expect(page.locator('[data-needs="visit"]')).toHaveCount(1);
    await expect(page.getByTestId("bp-choose")).toHaveAttribute("data-needs", "visit");
    await expect.poll(async () => {
      const ring = await page.getByTestId("bw-needs").boundingBox();
      const go = await page.getByTestId("bp-choose").boundingBox();
      return ring && go ? Math.abs(ring.x + 3 - go.x) + Math.abs(ring.y + 3 - go.y) : 99;
    }).toBeLessThan(4);
    await page.getByTestId("bp-choose").click();
    // the stamp keeps clear of the line under it
    const stamp = (await page.getByTestId("bp-grade").boundingBox())!;
    const below = (await page.locator(".bp-result-how .story").boundingBox())!;
    expect(stamp.y + stamp.height).toBeLessThanOrEqual(below.y);
    await page.getByTestId("bp-done").click();
    await unmoved(page);
  });
}

test("the laws sheet keeps Close in view and asks once before a law is passed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await pastFirstElection(page);
  await page.getByText("Laws for the whole region").click();
  const sheet = page.locator(".bw-laws");
  await expect(sheet).toBeVisible();
  await sheet.evaluate((e) => { e.scrollTop = e.scrollHeight; });
  const close = sheet.locator(".bw-tree-head .btn-close");
  const sb = (await sheet.boundingBox())!, cb = (await close.boundingBox())!;
  expect(cb.y).toBeGreaterThanOrEqual(sb.y);
  expect(cb.y + cb.height).toBeLessThanOrEqual(sb.y + sb.height);
  await sheet.evaluate((e) => { e.scrollTop = 0; });
  // Pass asks once, with the same counts the sheet gives; Not now changes nothing
  const law = page.locator(".bw-law").first();
  // the line gives the people share too (cold recheck, new 3), and the ask says the same
  const counts = (await law.getByTestId("bw-law-backers").textContent())!.match(/(\d+) of (\d+) now, (\d+) after\. They hold ([\d.]+) in every 100 people now, ([\d.]+) after/)!;
  await law.getByTestId("bw-law-act").click();
  await expect(law.getByTestId("bw-law-ask")).toContainText(`${counts[1]} of ${counts[2]} councils back you now, ${counts[3]} after. They hold ${counts[4]} in every 100 people now, ${counts[5]} after. Pass it?`);
  await law.getByTestId("bw-law-back").click();
  await expect(law.getByTestId("bw-law-ask")).toHaveCount(0);
  await expect(law).toContainText("Not in force.");
  await law.getByTestId("bw-law-act").click();
  await law.getByTestId("bw-law-yes").click();
  await expect(law).toContainText("In force now.");
  await close.click();
  await expect(sheet).toHaveCount(0);
  await unmoved(page);
});

test("the wheel over the map never scrolls the page, and a zoom out is never a frame of plain sea", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fresh(page);
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 600);
  await unmoved(page);
  await page.locator(".bw-league-row").first().click();
  await page.waitForTimeout(800);
  // sample the top band of the map every frame while it zooms back out to Wales
  const flat = page.evaluate(() => new Promise<number>((done) => {
    const c = document.querySelector<HTMLCanvasElement>(".bw-map canvas")!, ctx = c.getContext("2d")!;
    let worst = 0;
    const t0 = performance.now();
    const tick = () => {
      const d = ctx.getImageData(Math.round(c.width * 0.2), Math.round(c.height * 0.04), Math.round(c.width * 0.45), 1).data;
      const counts = new Map<string, number>();
      for (let i = 0; i < d.length; i += 4) { const k = `${d[i]},${d[i + 1]},${d[i + 2]}`; counts.set(k, (counts.get(k) ?? 0) + 1); }
      worst = Math.max(worst, Math.max(...counts.values()) / (d.length / 4));
      if (performance.now() - t0 < 700) requestAnimationFrame(tick); else done(worst);
    };
    requestAnimationFrame(tick);
  }));
  await page.keyboard.press("Escape");
  expect(await flat, "the largest share of one flat colour across the map's top band mid zoom").toBeLessThan(0.6);
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, -600);
  await unmoved(page);
});

test("each figure in the region list says what it is", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fresh(page);
  const rows = page.locator(".bw-league-row");
  await expect(rows).toHaveCount(22);
  for (const text of await page.locator(".bw-league-mean").allTextContents()) expect(text).toMatch(/^scores \d/);
  for (const text of await page.locator(".bw-league-backs").allTextContents()) expect(text).toMatch(/^backing [\d.]+, (backs you|not yet)$/);
  // one line a row, even for the longest names at 1280 wide
  const heights = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(2);
  for (const text of await page.locator(".bw-group-low").allTextContents()) expect(text).toMatch(/of 10$/);
});
