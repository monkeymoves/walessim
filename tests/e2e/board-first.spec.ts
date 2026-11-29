// A newcomer's first minute on All Wales (first-impressions round, docs/design/luke-notes.md): one
// short hint at a time. The aim and the two scores come first, pinned under their scores; then the
// map, the council and the build menu, each moved on by doing it; the clock's lesson the first time
// time runs. Every hint is under 18 words, has Got it, and never shows again once done.
import { expect, test, type Page } from "@playwright/test";
import { freshBoard, STOPS_OFF } from "./board-fresh";

const HINTS = '[data-testid="bw-guide"], [data-testid="bw-clock-lesson"]';
const GOT_IT = /^(Got it|Deall)$/;

/** Exactly one hint on screen, its words under 18, and no needs-you outline beside it: the note says what to do (cold playtest 11, must fix 2). */
async function oneHint(page: Page): Promise<void> {
  await expect(page.locator(HINTS)).toHaveCount(1);
  await expect(page.getByTestId("bw-needs")).toHaveCount(0);
  const text = await page.locator(HINTS).locator("p.story-small").innerText();
  expect(text.trim().split(/\s+/).length, text).toBeLessThan(18);
}

for (const lang of ["en", "cy"] as const) {
  test(`a newcomer meets one short hint at a time, and never again once done (${lang})`, async ({ page }) => {
    // no stop cards in the first seasons, so the clock's lesson is the only thing to show when time runs
    const errors = await freshBoard(page, { board: "wales", lang, forget: ["guide", "clocktaught"], prefs: { stops: { ...STOPS_OFF, visit: false } }, go: "clock" });
    const note = page.getByTestId("bw-guide");

    for (const [read, score] of [["goal", "bw-score-left"], ["life", "bw-score-life"]] as const) {
      await expect(note).toHaveAttribute("data-note", read);
      await oneHint(page);
      // pinned under its score on the top strip, clear of the panel on the right (once it has slid in)
      await page.waitForTimeout(600);
      const n = (await note.boundingBox())!, s = (await page.getByTestId(score).boundingBox())!, right = (await page.locator(".bw-right").boundingBox())!;
      expect(n.y).toBeGreaterThanOrEqual(s.y + s.height);
      expect(n.x + n.width).toBeLessThanOrEqual(right.x);
      await note.getByRole("button", { name: GOT_IT }).click();
    }

    await expect(note).toHaveAttribute("data-note", "map");
    await oneHint(page);
    await page.locator(".bw-league-row").first().click();
    await expect(note).toHaveAttribute("data-note", "council");
    await oneHint(page);
    await page.getByTestId("bw-build-here").click();
    await expect(note).toHaveAttribute("data-note", "build");
    await oneHint(page);
    await page.locator(".bw-ticket:not(.locked) [data-testid^=bw-opt-]").first().click();
    await page.locator("[data-testid=bw-build-it]:not([disabled])").first().click();
    await expect(page.locator(HINTS)).toHaveCount(0);

    // close the menu and the council, then start time: the clock's lesson, alone
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.getByTestId("bw-play").click();
    await expect(page.getByTestId("bw-clock-lesson")).toBeVisible();
    await oneHint(page);
    await page.getByTestId("bw-clock-lesson").getByRole("button", { name: GOT_IT }).click();
    await expect(page.locator(HINTS)).toHaveCount(0);

    // back in this browser: no hint comes back, running or not
    await page.reload();
    await page.getByTestId("bw-resume").click();
    await expect(page.getByTestId("bw-clock")).toBeVisible();
    await page.getByTestId("bw-play").click();
    await page.waitForTimeout(1500);
    await expect(page.locator(HINTS)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
