// The home page and its first ten seconds (Luke's notes 6 and 9). Nothing on it is covered or cut
// off at the common sizes, in either language, with or without saved games; a newcomer has one
// stamp, the game on the map; Carry on appears only for a saved game and names its board; a phone
// is told plainly the games want a bigger screen and can still open the atlas.
import { test, expect, type Page } from "@playwright/test";
import { boardPrefix, PICKED_KEY, runKey } from "../../src/board/ui/saveKeys";
import { DEFAULT_BOARD_NAME } from "./board-fresh";

const SIZES = [[1280, 800], [1440, 900], [1920, 1080], [1280, 720], [390, 844]] as const;

async function fresh(page: Page, set: Record<string, string> = {}): Promise<void> {
  await page.goto("/");
  await page.evaluate((kv) => {
    for (const k of Object.keys(localStorage)) if (k.startsWith("etifeddiaeth.")) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v);
  }, set);
  await page.reload();
  await expect(page.locator(".title-map canvas").first()).toBeAttached({ timeout: 30_000 });
}

/** Rectangles that must not cover one another, and anything wider than the page. */
async function clashes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const box = (s: string) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
    const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const sheet = box(".title-sheet");
    for (const s of [".title-line", ".title-foot"]) { const b = box(s); if (sheet && b && hit(sheet, b)) out.push(`sheet covers ${s}`); }
    if (document.documentElement.scrollWidth > innerWidth) out.push("page scrolls sideways");
    for (const e of document.querySelectorAll(".title button, .title a, .title p, .title h1, .tl-tick, .tl-era")) {
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > innerWidth + 1 || r.left < -1)) out.push(`cut off: ${e.className || e.tagName}`);
    }
    return out;
  });
}

for (const [w, h] of SIZES) {
  for (const lang of ["en", "cy"]) {
    test(`nothing on the home page is covered or cut off at ${w}x${h} (${lang}, games saved)`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await fresh(page, { "etifeddiaeth.v1.lang": lang, "etifeddiaeth.v1.save": "x", [PICKED_KEY]: "wales", [runKey(boardPrefix("wales"))]: "b3.x" });
      expect(await clashes(page)).toEqual([]);
      await expect(page.locator(".title-ways .btn-stamp")).toHaveCount(1);
      // a saved four-year game is never offered: that game is retired (ADR 0017)
      await expect(page.getByTestId("way-yfory")).toHaveCount(0);
    });
  }
}

test("a newcomer has one game, the game on the map; the retired four-year game shows only to carry one on", async ({ page }) => {
  await fresh(page);
  await expect(page.locator(".title-ways .btn-stamp")).toHaveCount(1);
  await expect(page.getByTestId("way-bwrdd")).toHaveText("Play on the map");
  await expect(page.getByTestId("way-yfory")).toHaveCount(0);
  await expect(page.getByText(/Carry on/)).toHaveCount(0);
});

test("after starting a game on the map, the home page offers to carry it on and names its board", async ({ page }) => {
  await fresh(page);
  await page.getByTestId("way-bwrdd").click();
  await page.getByTestId("bw-go").click({ timeout: 30_000 });
  await page.goto("/#/");
  await expect(page.getByTestId("way-bwrdd")).toHaveText("Carry on your game on the map");
  await expect(page.locator('[data-way="bwrdd"] .small')).toContainText(DEFAULT_BOARD_NAME);
  await page.getByTestId("way-bwrdd").click();
  await expect(page.getByTestId("bw-resume").first()).toBeVisible({ timeout: 30_000 });
});

test("a phone is told the games want a bigger screen, and can open the atlas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await expect(page.getByTestId("title-phone")).toBeVisible();
  await expect(page.getByTestId("way-bwrdd")).toHaveCount(0);
  await expect(page.getByTestId("way-yfory")).toHaveCount(0);
  await page.getByTestId("way-heddiw").click();
  await expect(page).toHaveURL(/#\/heddiw/);
  await expect(page.getByTestId("explorer-table")).toBeVisible({ timeout: 30_000 });
});

test("the page carries share tags with an image that is served", async ({ page, request }) => {
  await fresh(page);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/\/share\.jpg$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const res = await request.get("/share.jpg");
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toContain("image/jpeg");
});
