// All Wales at 1280 by 800 (v3-wales.md section 2, "Map density"): five group chips by the map,
// each a target of 24 pixels or more; at Wales zoom no build rings or momentum marks, at most one
// mark a council, and no two marks overlapping; each chip zooms the map to its group (the panel is
// that group's), where no two marks overlap either, and Escape comes back. Played a few years in,
// so there are builds and news to draw. The canvas's own stitches and names keep clear of each
// other and of these marks by src/map/clearSpots.ts (unit tested there and in mapDensity.test.ts).
import { expect, test, type Page } from "@playwright/test";
import { BOARDS, freshBoard } from "./board-fresh";
import { enabled, quietWalk, settle } from "./board-play";

test.skip(!BOARDS.includes("wales"), "All Wales is not built");
test.use({ viewport: { width: 1280, height: 800 } });

interface Box { x: number; y: number; width: number; height: number }
/** The area two boxes share, in square pixels. */
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** Build the cheapest thing on offer in a council by its league row. */
async function build(page: Page, council: RegExp): Promise<void> {
  await page.keyboard.press("Escape");
  await page.locator(".bw-league-row", { hasText: council }).first().click();
  await page.getByTestId("bw-build-here").click();
  const it = enabled(page, "bw-build-it");
  await page.locator("[data-testid^=bw-opt-]:not([disabled])").first().click().catch(() => undefined);
  if (await it.count()) await it.first().click().catch(() => undefined);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
}

/** Run on, step by step, for some seasons, settling whatever asks with its first choice. */
async function runSeasons(page: Page, n: number): Promise<void> {
  const seen = quietWalk();
  for (let done = 0, guard = 0; done < n && guard < n * 10; guard++) {
    if (await settle(page, seen)) continue;
    await enabled(page, "bw-next-season").click({ timeout: 3000 }).then(() => done++, () => undefined);
    await page.waitForTimeout(40);
  }
}

test("All Wales reads at 1280 by 800: five chips, one mark a council, nothing on top of anything", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = await freshBoard(page, { board: "wales", prefs: { stepByStep: true, stops: {} }, go: "clock" });
  // the five groups, in the board's order, each a big enough target
  const chips = page.getByTestId("bw-groups").locator("button.bw-group-chip");
  await expect(chips).toHaveCount(5);
  for (const box of await chips.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as Box))) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
  for (const c of [/Cardiff/, /Gwynedd/, /Powys/, /Wrexham/]) await build(page, c);
  await runSeasons(page, 14);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await page.screenshot({ path: test.info().outputPath("wales-zoom.png") });
  // at Wales zoom: no build rings or momentum marks, at most one mark a council, none overlapping
  await expect(page.locator(".bw-marks-svg .bw-ring")).toHaveCount(0);
  await expect(page.locator(".bw-marks-svg .bw-tip-mark")).toHaveCount(0);
  const marks = await page.locator(".bw-marks-svg .bw-wmark").evaluateAll((els) => els.map((e) => ({ council: e.getAttribute("data-council"), box: e.getBoundingClientRect().toJSON() as Box })));
  const councils = marks.map((m) => m.council);
  expect(new Set(councils).size, "one mark a council").toBe(councils.length);
  for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
    expect(shared(marks[i]!.box, marks[j]!.box), `${marks[i]!.council} and ${marks[j]!.council} overlap`).toBeLessThan(4);
  }
  // each chip zooms to its group: the panel is that group's, with a way back, and the marks there
  // (build rings, momentum marks, the words) print over none of each other
  for (let g = 0; g < 5; g++) {
    await chips.nth(g).click();
    await expect(page.getByTestId("bw-group-back")).toBeVisible();
    await expect(chips.nth(g)).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(800);
    await page.screenshot({ path: test.info().outputPath(`group-zoom-${g}.png`) });
    const boxes = await page.locator(".bw-marks .bw-ring, .bw-marks .bw-tip-mark, .bw-marks .bw-news, .bw-marks .bw-ring-year")
      .evaluateAll((els) => els.map((e) => ({ what: `${e.getAttribute("class")} ${e.textContent ?? ""}`.trim(), box: e.getBoundingClientRect().toJSON() as Box })));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      expect(shared(boxes[i]!.box, boxes[j]!.box), `group ${g}: ${boxes[i]!.what} on ${boxes[j]!.what}`).toBeLessThan(4);
    }
    // a card that opened meanwhile takes the first Escape (Escape closes one thing), so answer it first
    for (let guard = 0, seen = quietWalk(); guard < 10 && (await settle(page, seen)); guard++);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-group-back")).toHaveCount(0);
  }
  // the page never scrolls sideways at this size
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
  expect(errors).toEqual([]);
});
