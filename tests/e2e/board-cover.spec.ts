// Playtest 11 recheck (docs/design/playtest-11-board-cold.md, "New blockers for a newcomer"), the
// things cut off or covered:
// - blocker 4: every choice on a light place's visit sits whole above Choose, at 1280 x 800 and
//   1440 x 900, with nothing scrolled;
// - blocker 6: the guide's notes keep clear of the colour key, the Next line and the north coast, the
//   clock's lesson keeps clear of the colour key, and a held card never cuts a map callout.
import { expect, test, type Page } from "@playwright/test";

import { runOn, showAllBuilds } from "./board-play";
import { freshBoard, STOPS_OFF } from "./board-fresh";
import { firstElection, resumeBoard } from "./board-saved";

type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const box = async (page: Page, sel: string): Promise<Box> => (await page.locator(sel).first().boundingBox())!;

/** Build in Blaenau Gwent something that offers Ebbw Vale (a light place), then go to the visit. */
async function openVisit(page: Page): Promise<void> {
  const council = page.locator(".bw-league-row", { hasText: "Blaenau Gwent" });
  await council.click();
  await page.getByTestId("bw-build-here").click();
  const tickets = page.locator("[data-testid=bw-build] [data-testid^=bw-opt-]");
  await showAllBuilds(page);
  for (let i = 0; i < (await tickets.count()); i++) {
    await tickets.nth(i).click();
    const build = page.locator('[data-testid="bw-build-it"]:not([disabled])');
    if (!(await build.count())) continue;
    await build.first().click();
    for (let k = 0; k < 8 && !(await page.getByTestId("bp-visit").count()); k++) {
      if (await page.getByTestId("bw-stop-visit").count()) await page.getByTestId("bw-stop-visit").click();
      else if (await page.getByTestId("bw-stop-on").count()) await page.getByTestId("bw-stop-on").first().click();
      else await runOn(page);
    }
    if (await page.getByTestId("bp-visit").count()) return;
    await council.click().catch(() => undefined);
    await page.getByTestId("bw-build-here").click().catch(() => undefined);
  }
  throw new Error("no visit offered");
}

for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  test(`every choice on a visit sits whole above Choose at ${vp.width} x ${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await resumeBoard(page, firstElection(false), { prefs: { stepByStep: true, stops: { ...STOPS_OFF, visit: true } } });
    await openVisit(page);
    await expect(page.getByTestId("bp-light")).toBeVisible();
    const foot = await box(page, ".bp-foot");
    const sheet = await box(page, ".bp-sheet");
    const options = page.locator("[data-testid^=bp-opt-]");
    expect(await options.count()).toBeGreaterThan(1);
    for (const b of await options.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as { top: number; bottom: number }))) {
      expect(b.top).toBeGreaterThanOrEqual(sheet.y);
      expect(b.bottom, "a choice runs under Choose and Leave").toBeLessThanOrEqual(foot.y + 0.5);
    }
  });

  test(`the guide and the clock's lesson keep clear of the colour key and the north at ${vp.width} x ${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await freshBoard(page, { board: "wales", forget: ["guide", "clocktaught"], prefs: { stops: STOPS_OFF }, go: "clock" });
    const map = await box(page, ".bw-map");
    for (const note of ["map", "council"]) {
      if (note === "council") await page.locator(".bw-league-row").first().click();
      const n = page.getByTestId("bw-guide");
      await expect(n).toHaveAttribute("data-note", note);
      const nb = (await n.boundingBox())!;
      expect(meets(nb, await box(page, ".bw-colour")), `the ${note} note covers the colour key`).toBe(false);
      // the top half of the map holds the north coast (Anglesey, Bangor) and the Next line
      expect(nb.y, `the ${note} note sits over the north`).toBeGreaterThan(map.y + map.height / 2);
      if (note === "council") expect(meets(nb, await box(page, "[data-testid=bw-build-here]")), "the council note covers Build").toBe(false);
    }
    await page.getByRole("button", { name: "Skip the guide" }).click();
    await page.keyboard.press("Escape");
    await page.getByTestId("bw-play").click();
    const lesson = page.getByTestId("bw-clock-lesson");
    await expect(lesson).toBeVisible();
    await expect.poll(async () => meets((await lesson.boundingBox())!, await box(page, ".bw-colour"))).toBe(false);
    // the key stepped up for it stays clear of the region cards above
    expect(meets(await box(page, ".bw-colour"), await box(page, ".bw-groups-strip"))).toBe(false);
  });
}

test("a held card never cuts a map callout", async ({ page }) => {
  const stops = { ...STOPS_OFF, warning: true, tipping: true, deal_due: true, finished: true };
  await resumeBoard(page, firstElection(false), { prefs: { stepByStep: false, stops } });
  // zoomed to a group, so the map carries words (at Wales zoom it carries small marks instead);
  // by the group strip, as an open council stops time (Luke, 29 Nov 2026)
  await page.getByTestId("bw-group-south_east").click();
  let seen = 0;
  for (let i = 0; i < 400 && seen < 3; i++) {
    if (await page.locator("[data-needs-card]").count()) {
      await page.waitForTimeout(200);
      const r = await page.evaluate(() => {
        const cards = [...document.querySelectorAll("[data-needs-card]")].map((e) => e.getBoundingClientRect());
        const words = [...document.querySelectorAll(".bw-marks :is(.bw-news, .bw-ring-year)")];
        const cut = words.filter((w) => {
          const b = w.getBoundingClientRect();
          return getComputedStyle(w).visibility !== "hidden" && cards.some((c) => b.left < c.right && c.left < b.right && b.top < c.bottom && c.top < b.bottom);
        });
        return { words: words.length, cut: cut.map((w) => w.textContent) };
      });
      expect(r.cut).toEqual([]);
      if (r.words) seen++;
      if (await page.getByTestId("bw-respond").count()) await page.getByTestId("bw-respond-pick").first().click().catch(() => undefined);
      else if (await page.getByTestId("bw-term").count()) {
        if (await page.getByTestId("bw-deal").count()) await page.getByTestId("bw-deal").first().click().catch(() => undefined);
        await page.getByTestId("bw-term-on").click().catch(() => undefined);
      } else await page.getByTestId("bw-stop-on").first().click().catch(() => undefined);
      continue;
    }
    if ((await page.getByTestId("bw-play").getAttribute("aria-pressed")) === "false") await page.getByTestId("bw-play").click().catch(() => undefined);
    await page.waitForTimeout(150);
  }
  // the check above met cards with words on the map, so it was not empty
  expect(seen).toBeGreaterThan(0);
});
