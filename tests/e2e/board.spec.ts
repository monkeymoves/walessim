// The board (#/bwrdd) end to end (docs/design/v2-board.md 16.7, v3-wales.md section 5, package
// 19): a full game step by step in English on All Wales and on the South East, each with a place
// visit, an election and the end screen in order (on All Wales read by group); a turn in Cymraeg
// on each; one South East game on the clock at fast speed with pause and resume and a hard stop
// that holds the clock; the run code round trip; axe on each screen; the board's rule book pages
// with its boards and groups; and #/yfory still plays a v1 turn.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { BOARDS, freshBoard, STOPS_OFF } from "./board-fresh";
import { axe, checkEnd, enabled, settle, startAndBuild, stepToEnd, visible, type Seen } from "./board-play";

interface Setup { board: string; lang: "en" | "cy"; stepByStep: boolean; softStops?: boolean }

/**
 * Each board's first build, one that offers a place visit: the council's row and the project.
 * The South East visits a light place (the Gwent Levels); All Wales and the North the sea front at
 * Rhyl; Mid and West Machynlleth; the South West Port Talbot. A board built but not named here is
 * still played, with skills-college in the first council row that matches.
 */
const FIRST: Record<string, [RegExp, string]> = {
  wales: [/Denbighshire/, "coast-wetlands"],
  southeast: [/Newport/, "coast-wetlands"],
  north: [/Denbighshire/, "coast-wetlands"],
  midwest: [/Powys/, "social-homes"],
  southwest: [/Neath Port Talbot/, "skills-college"],
};
/** Every board built is played. */
const PLAYED = BOARDS;

/** A fresh board: no saved run or endings found, the guide done, the language and clock settings chosen. */
const fresh = (page: Page, s: Setup): Promise<string[]> =>
  freshBoard(page, { board: s.board, lang: s.lang, forget: ["endings"], prefs: { stepByStep: s.stepByStep, stops: s.softStops ? {} : STOPS_OFF } });

for (const board of PLAYED) {
  test(`a full board game step by step in English on ${board}`, async ({ page }) => {
    test.setTimeout(board === "wales" ? 480_000 : 300_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors = await fresh(page, { board, lang: "en", stepByStep: true, softStops: true });
    await expect(page.getByTestId("bw-go")).toBeVisible();
    await axe(page, "start");
    const [council, project] = FIRST[board] ?? [/./, "skills-college"];
    await startAndBuild(page, council, project);
    const seen: Seen = { visit: null, respond: false, term: false, axeBoard: false, axeTerm: false };
    await stepToEnd(page, seen);
    expect(seen.term, "an election term report").toBe(true);
    expect(seen.visit, "a place visit").not.toBeNull();
    await expect(page.locator(".be-stills")).toBeVisible();
    await checkEnd(page, "en", board);
    expect(await page.locator("html").getAttribute("lang")).toBe("en");
    expect(errors).toEqual([]);
  });

  test(`a turn in Cymraeg on ${board}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors = await fresh(page, { board, lang: "cy", stepByStep: true, softStops: true });
    await page.getByTestId("bw-go").click();
    await expect(page.getByTestId("bw-clock")).toBeVisible({ timeout: 20_000 });
    const year = () => page.getByTestId("bw-year").textContent();
    const first = await year();
    const seen: Seen = { visit: "none", respond: false, term: false, axeBoard: false, axeTerm: false };
    // a year of seasons, step by step, settling what asks on the way
    for (let guard = 0; guard < 60 && (await year()) === first; guard++) {
      if (await settle(page, seen)) continue;
      if (!seen.axeBoard) { await axe(page, "board in Cymraeg"); seen.axeBoard = true; }
      await enabled(page, "bw-next-season").click({ timeout: 3000 }).catch(() => undefined);
      await page.waitForTimeout(60);
    }
    expect(await year()).not.toBe(first);
    expect(await page.locator("html").getAttribute("lang")).toBe("cy");
    // no raw key or empty slot anywhere on the board
    expect(await page.getByTestId("board").innerText()).not.toMatch(/\{\w+\}|board(ui|end|clock)?\.[a-z]+\.[a-z]/);
    expect(errors).toEqual([]);
  });
}

test("a board game on the clock at fast speed, with pause, resume and a hard stop", async ({ page }) => {
  test.setTimeout(480_000);
  const errors = await fresh(page, { board: "southeast", lang: "en", stepByStep: false });
  await page.getByTestId("bw-go").click();
  await expect(page.getByTestId("bw-play")).toBeVisible({ timeout: 20_000 });
  const year = () => page.getByTestId("bw-year").textContent();
  // the game opens paused: nothing moves until play
  const opening = await year();
  await page.waitForTimeout(1600);
  expect(await year()).toBe(opening);
  await page.getByTestId("bw-play").click();
  await expect(page.getByTestId("bw-play")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(year, { timeout: 15_000 }).not.toBe(opening);
  // pause holds the date; play carries on
  await page.getByTestId("bw-play").click();
  await expect(page.getByTestId("bw-play")).toHaveAttribute("aria-pressed", "false");
  const paused = await year();
  await page.waitForTimeout(2000);
  expect(await year()).toBe(paused);
  await page.getByTestId("bw-play").click();
  // play carries on, until an event or the election holds it again
  const moved = async () => (await year()) !== paused || (await visible(page, "bw-respond")) || (await visible(page, "bw-term"));
  await expect.poll(moved, { timeout: 15_000 }).toBe(true);
  // the first election (May 2030) is a hard stop: the clock holds while the term report is open
  await expect(page.getByTestId("bw-term").or(page.getByTestId("bw-respond"))).toBeVisible({ timeout: 60_000 });
  const held = await year();
  await page.waitForTimeout(2000);
  expect(await year()).toBe(held);
  const seen: Seen = { visit: "none", respond: false, term: false, axeBoard: true, axeTerm: false };
  for (let guard = 0; guard < 600; guard++) {
    if (await visible(page, "bw-end")) break;
    if (await settle(page, seen)) continue;
    const play = page.getByTestId("bw-play");
    if ((await play.count()) && (await play.getAttribute("aria-pressed")) === "false" && (await play.isEnabled())) await play.click();
    await page.waitForTimeout(250);
  }
  await expect(page.getByTestId("bw-end")).toBeVisible();
  expect(seen.term).toBe(true);
  // the time-lapse plays on the map, can be paused, skipped and scrubbed
  await expect(page.getByTestId("be-lapse")).toBeVisible();
  // the year strip under the time-lapse runs the width of the map
  expect((await page.getByTestId("be-lapse").locator(".bw-tl-track").boundingBox())!.width).toBeGreaterThan(600);
  await page.getByTestId("be-lapse-pause").click();
  await page.getByTestId("be-lapse-skip").click();
  await expect(page.getByTestId("be-lapse-again")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the board's pages in the rule book, beside v1's", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("etifeddiaeth.v1.lang", "en"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/llyfr");
  await expect(page.getByTestId("book-contents")).toBeVisible();
  await page.getByTestId("book-board-tab").click();
  await expect(page.getByTestId("board-book")).toBeVisible({ timeout: 15_000 });
  // every board is listed, and a board in groups shows its groups with their councils
  const boards = page.getByTestId("board-book-boards");
  await expect(boards.locator("tr[data-board]")).toHaveCount(BOARDS.length);
  if (BOARDS.includes("wales")) await expect(page.getByTestId("board-book-groups-wales").locator("li")).toHaveCount(5);
  await page.getByTestId("board-rule-S1").click();
  await expect(page.getByTestId("board-rule-page")).toBeVisible();
  for (const p of ["links", "projects", "events", "endings", "chapters"]) {
    await page.goto(`/#/llyfr/bwrdd/${p}`);
    await expect(page.getByTestId(`board-${p}`)).toBeVisible();
  }
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(res.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  // v1's own pages are unchanged
  await page.goto("/#/llyfr/R05");
  await expect(page.getByTestId("rule-page")).toBeVisible();
});

test("#/yfory still plays a v1 turn", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/yfory");
  await page.evaluate(() => {
    for (const k of ["etifeddiaeth.v1.save", "etifeddiaeth.v1.yfory.letters", "etifeddiaeth.v1.yfory.daily"]) localStorage.removeItem(k);
    localStorage.setItem("etifeddiaeth.v1.lang", "en");
    localStorage.setItem("etifeddiaeth.v1.yfory.onboard", JSON.stringify(["__skip", "hand", "ticket", "play", "region", "post", "commit", "strands", "pull", "trust"]));
  });
  await page.goto("/#/yfory?seed=20261126");
  await page.reload();
  await expect(page.locator(".yf")).toBeVisible({ timeout: 30_000 });
  await page.locator(".yf-hook .btn-stamp").click();
  await expect(page.locator(".yf-hand")).toBeVisible();
  const first = await page.locator(".topbar-year").textContent();
  await page.getByTestId("end-turn").click();
  const sheet = page.getByTestId("end-sheet");
  if (await sheet.isVisible().catch(() => false)) {
    for (const id of ["end-save", "end-lose", "end-anyway"]) {
      const b = sheet.getByTestId(id);
      if (await b.count()) { await b.click(); break; }
    }
  }
  for (let guard = 0; guard < 30; guard++) {
    if ((await page.locator(".topbar-year").textContent()) !== first) break;
    const shock = page.locator(".yf-shock .btn-tab");
    if (await shock.count()) await shock.first().click();
    const go = page.locator(".yf-rail .yf-go");
    if (await go.count()) await go.first().click().catch(() => undefined);
    await page.waitForTimeout(400);
  }
  expect(await page.locator(".topbar-year").textContent()).not.toBe(first);
  expect(errors).toEqual([]);
});
