// Cold playtest 11 (docs/design/playtest-11-board-cold.md), the held clock on All Wales:
// - must fix 2: Play (and Space) closes the sheet that holds the clock and time runs; no outline on
//   Play while a guide note says what to do;
// - must fix 4: after a lost election the outline and the chip are on the deals, with no greyed
//   Carry on in the foot; once a deal is picked, one Carry on;
// - must fix 5: the "Waiting for you" tab never covers a card's words;
// - should fix 3: Space with a guide note's button focused works the clock, and the clock lesson
//   never covers Pause;
// - should fix 7: the chip's "press Carry on" presses it; locked tickets do not look clickable.
import { existsSync, readFileSync } from "fs";
import { expect, test, type Page } from "@playwright/test";
import { act, encodeRun, newBoard, options, tick, type BoardModel } from "../../src/board/engine/api";
import { acceptBoardModel } from "../../src/board/model";
import { BOARDS, freshBoard, keyOf } from "./board-fresh";

test.skip(!BOARDS.includes("wales"), "All Wales is not built");

type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The All Wales model the preview serves (as board-fresh.ts finds the built files). */
function walesModel(): BoardModel {
  const dir = process.env["E2E_DIST"] ?? (existsSync(new URL("../../dist/boards.json", import.meta.url)) ? new URL("../../dist/", import.meta.url).pathname : new URL("../../public/", import.meta.url).pathname);
  return acceptBoardModel(JSON.parse(readFileSync(`${dir.replace(/\/$/, "")}/board-model.wales.json`, "utf8")));
}

/** A run code one season before a lost first election with nothing built, and no event waiting in that season. */
function beforeLostElection(): string {
  const model = walesModel();
  for (let g = 1; g < 40; g++) {
    let s = newBoard(model, g, model.starts[0]!.id);
    for (let i = 0; i < model.game.steps && s.phase !== "ended"; i++) {
      while (s.phase === "respond") s = act(model, s, options(model, s).find((o) => o.allowed && o.action.kind === "respond")!.action);
      const r = tick(model, s);
      if (r.report.stops.some((x) => x.kind === "election")) {
        if (r.state.phase === "play" && r.state.pending.some((p) => p.kind === "deal")) return encodeRun(s);
        break;
      }
      s = r.state;
    }
  }
  throw new Error("no game loses its first election with nothing built");
}

/** Every text box on the cards that the needs-you tab meets. */
const wordsUnderTab = (page: Page): Promise<string[]> => page.evaluate(() => {
  const tab = document.querySelector('[data-testid="bw-needs-tab"]');
  if (!tab) return [];
  const t = tab.getBoundingClientRect();
  const out: string[] = [];
  for (const card of document.querySelectorAll("[data-needs-card]")) {
    const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        // a pixel's grace: a line box's edge is not its letters
        if (r.left < t.right - 1 && t.left < r.right - 1 && r.top < t.bottom - 1 && t.top < r.bottom - 1) out.push(n.textContent.trim().slice(0, 40));
      }
    }
  }
  return out;
});

test("Play and Space close the sheet that holds the clock, and time runs", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await freshBoard(page, { board: "wales", prefs: { stepByStep: false }, go: "play" });
  const play = page.getByTestId("bw-play");
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "true");
  // running, the build menu opens and holds the clock: Play closes it and time runs on
  await page.locator(".bw-league-row").first().click();
  await page.getByTestId("bw-build-here").click();
  await expect(page.getByTestId("bw-build")).toBeVisible();
  await expect(page.getByTestId("bw-clock-status")).toContainText("build menu");
  await play.click();
  await expect(page.getByTestId("bw-build")).toHaveCount(0);
  await expect(play).toHaveAttribute("data-face", "pause");
  // paused, the laws sheet open: Play closes it and runs
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Laws for/ }).first().click();
  await expect(page.locator('[data-needs-close="laws"]')).toBeVisible();
  await play.click();
  await expect(page.locator('[data-needs-close="laws"]')).toHaveCount(0);
  await expect(play).toHaveAttribute("data-face", "pause");
  // Space does the same with the branches open
  await play.click();
  await page.getByTestId("bw-tree-open").click();
  await expect(page.locator('[data-needs-close="tree"]')).toBeVisible();
  await page.locator("body").focus();
  await page.keyboard.press(" ");
  await expect(page.locator('[data-needs-close="tree"]')).toHaveCount(0);
  await expect(play).toHaveAttribute("data-face", "pause");
});

test("no outline on Play while a guide note says what to do; Space with its button focused starts time; the lesson clears Pause", async ({ page }) => {
  for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(vp);
    await freshBoard(page, { board: "wales", prefs: { stepByStep: false }, forget: ["guide", "clocktaught"], go: "play" });
    await expect(page.getByTestId("bw-guide")).toBeVisible();
    await page.waitForTimeout(400);
    await expect(page.getByTestId("bw-needs")).toHaveCount(0);
    await expect(page.getByTestId("bw-needs-chip")).toHaveCount(0);
    // the first Space works with the note's button focused
    await page.getByTestId("bw-guide").getByRole("button").first().focus();
    await page.keyboard.press(" ");
    await expect(page.getByTestId("bw-play")).toHaveAttribute("aria-pressed", "true");
    const lesson = await page.getByTestId("bw-clock-lesson").boundingBox();
    expect(lesson).not.toBeNull();
    expect(meets(lesson!, (await page.getByTestId("bw-play").boundingBox())!)).toBe(false);
  }
});

test("after a lost election the deals are outlined, with no greyed Carry on; then one Carry on", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await freshBoard(page, { board: "wales", prefs: { stepByStep: true } });
  await page.evaluate(({ k, run }) => localStorage.setItem(k, run), { k: `${keyOf("wales")}run`, run: beforeLostElection() });
  await page.reload();
  await page.getByTestId("bw-resume").click();
  await page.getByTestId("bw-next-season").click();
  await expect(page.getByTestId("bw-deals")).toBeVisible();
  await expect(page.getByTestId("bw-needs")).toHaveAttribute("data-needs-on", "answers");
  await expect(page.getByTestId("bw-needs-chip")).toContainText("choose one");
  await expect(page.getByTestId("bw-term-on")).toHaveCount(0);
  await expect(page.getByTestId("bw-term-first")).toBeVisible();
  expect(await wordsUnderTab(page)).toEqual([]);
  // the deal's own words start clear of the ring
  const ring = (await page.getByTestId("bw-needs").boundingBox())!;
  const list = (await page.locator('[data-needs="deals"]').boundingBox())!;
  expect(ring.x).toBeLessThan(list.x - 2);
  // scrolled away, the tab is not drawn over the report's head, and the foot brings the deals back
  await page.locator(".bw-term-scroll").evaluate((e) => e.scrollBy(0, 2000));
  await expect(page.getByTestId("bw-needs-tab")).toHaveCount(0);
  await page.getByTestId("bw-term-first").click();
  const scroller = (await page.locator(".bw-term-scroll").boundingBox())!;
  await expect.poll(async () => { const d = (await page.locator('[data-needs="deals"]').boundingBox())!; return d.y >= scroller.y - 1 && d.y + d.height <= scroller.y + scroller.height + 1; }).toBe(true);
  // a deal picked: Carry on, outlined, and one press goes on
  await page.locator("[data-testid=bw-deal]:not([disabled])").first().click();
  await expect(page.getByTestId("bw-term-on")).toBeEnabled();
  await expect(page.getByTestId("bw-needs")).toHaveAttribute("data-needs-on", "carryOn");
  await page.getByTestId("bw-term-on").click();
  await expect(page.getByTestId("bw-term")).toHaveCount(0);
});

for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  test(`the tab never covers a card's words, and the chip's Carry on is one click, at ${vp.width} x ${vp.height}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize(vp);
    const stops = { warning: true, keystone: true, tier_open: true, tipping: true, chapter: true, deal_due: true, purse_full: true, finished: true, year: false };
    await freshBoard(page, { board: "wales", prefs: { stepByStep: false, stops }, go: "play" });
    // build in two councils so tiers, visits and called-off cards come
    for (const council of ["Blaenau Gwent", "Merthyr Tydfil"]) {
      await page.locator(".bw-league-row", { hasText: council }).first().click();
      await page.getByTestId("bw-build-here").click();
      const allowed = page.locator(".bw-ticket:not(.locked) [data-testid^=bw-opt-]");
      await allowed.first().click();
      await page.locator("[data-testid=bw-build-it]:not([disabled])").first().click();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    }
    let cards = 0, chipped = false;
    const covered: string[] = [];
    for (let i = 0; i < 1500 && cards < 14; i++) {
      const tab = page.getByTestId("bw-needs-tab");
      if (await tab.count()) {
        await page.waitForTimeout(350); // past the card's slide in
        const under = await wordsUnderTab(page);
        if (under.length) covered.push(`${await page.getByTestId("bw-needs").getAttribute("data-needs-on")}: ${under.join(" | ")}`);
      }
      if (await page.getByTestId("bp-visit").count()) { await page.locator("[data-testid=bp-leave], .bp-visit [data-needs=visit] button").first().click().catch(() => undefined); continue; }
      const pick = page.locator('[data-needs="answers"] button:not([disabled]), [data-needs="deals"] button:not([disabled])');
      const on = page.locator('[data-needs="carry-on"]:not([disabled]), [data-testid="bw-stop-on"]');
      if (await pick.count()) { cards++; await pick.first().click().catch(() => undefined); continue; }
      if (await on.count()) {
        cards++;
        if (!chipped && (await page.getByTestId("bw-stop").count()) && (await page.locator('[data-testid="bw-stop"] [data-needs="carry-on"]').count())) {
          // the chip says "press Carry on": one click on it carries on
          chipped = true;
          const before = await page.getByTestId("bw-stop").innerText();
          await page.getByTestId("bw-needs-chip").click();
          await expect.poll(async () => ((await page.getByTestId("bw-stop").count()) ? page.getByTestId("bw-stop").innerText() : "")).not.toBe(before);
          continue;
        }
        await on.first().click().catch(() => undefined);
        continue;
      }
      if (await page.getByTestId("bw-end").count()) break;
      const play = page.getByTestId("bw-play");
      if ((await play.count()) && (await play.getAttribute("aria-pressed")) === "false") await play.click();
      await page.waitForTimeout(120);
    }
    expect(cards).toBeGreaterThan(6);
    expect(chipped).toBe(true);
    expect(covered).toEqual([]);
  });
}

test("a locked ticket is flat, not a raised ticket to click", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await freshBoard(page, { board: "wales", prefs: { stepByStep: false }, go: "play" });
  await page.locator(".bw-league-row").first().click();
  await page.getByTestId("bw-build-here").click();
  const locked = page.locator(".bw-ticket.locked").first();
  const open = page.locator(".bw-ticket:not(.locked)").first();
  await expect(locked).toBeVisible();
  const look = (l: typeof locked) => l.evaluate((e) => { const s = getComputedStyle(e); return { shadow: s.boxShadow, bg: s.backgroundColor + s.backgroundImage }; });
  const a = await look(locked), b = await look(open);
  expect(a.shadow).toBe("none");
  expect(b.shadow).not.toBe("none");
  expect(a.bg).not.toBe(b.bg);
  await locked.locator(".bw-ticket-face").hover();
  expect(await locked.locator(".bw-ticket-face").evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
});
