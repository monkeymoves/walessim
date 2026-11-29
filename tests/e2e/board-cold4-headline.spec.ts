// Cold playtest 11 (docs/design/playtest-11-board-cold.md), the headline part, on All Wales:
// must fix 6, the top strip never cuts its own words at 1280 and 1440 wide, in English and Welsh;
// must fix 8, Left for 2050 says where it stands against doing nothing, and the end leads with it in
// a hard future; must fix 9, the first fall in backing says why on the backers chip; must fix 13,
// "How the result is worked out" shows the working. Each game is made by the engine, saved as a run
// code and resumed, so the strip is seen at the moment that matters.
import { existsSync, readFileSync } from "fs";
import { expect, test, type Page } from "@playwright/test";
import { act, advance, encodeRun, newBoard, options, scores, stepsOf, type BoardModel, type BoardState } from "../../src/board/engine/api";
import { acceptBoardModel } from "../../src/board/model";
import { playForTest } from "../../src/board/ui/testPlay";
import { BOARDS, freshBoard, keyOf } from "./board-fresh";

/** The built All Wales model the preview serves (as board-fresh.ts chooses it: dist/ when built, else public/). */
function walesModel(): BoardModel {
  const dist = new URL("../../dist/board-model.wales.json", import.meta.url).pathname;
  const file = process.env["E2E_DIST"] ? `${process.env["E2E_DIST"].replace(/\/$/, "")}/board-model.wales.json` : existsSync(dist) ? dist : new URL("../../public/board-model.wales.json", import.meta.url).pathname;
  return acceptBoardModel(JSON.parse(readFileSync(file, "utf8")));
}

/** A game that builds nothing, run to `year` (events answered with their first answer). */
function idleTo(model: BoardModel, game: number, year: number): BoardState {
  let s = newBoard(model, game, model.starts[game % model.starts.length]!.id);
  for (let guard = 0; guard < 200 && s.phase !== "ended" && s.year < year; guard++) {
    const answer = options(model, s).find((o) => o.allowed && o.action.kind === "respond");
    if (answer) { s = act(model, s, answer.action); continue; }
    if (s.phase !== "play") break;
    s = advance(model, s, { maxSteps: stepsOf(model, 1) }).state;
  }
  return s;
}

/** Open the board on a saved run and carry on with it. */
async function resume(page: Page, state: BoardState, lang: "en" | "cy"): Promise<void> {
  await freshBoard(page, { board: "wales", lang });
  await page.evaluate(({ key, code }) => localStorage.setItem(key + "run", code), { key: keyOf("wales"), code: encodeRun(state) });
  await page.reload();
  await page.getByTestId("bw-resume").first().click();
}

/** Every text in the strip that overflows its box, and every chip that spills past its own edge. */
const cutWords = (page: Page) => page.locator(".bw-strip").evaluate((strip) => {
  const cut = [...strip.querySelectorAll("*")]
    .filter((e) => e.children.length === 0 && !e.classList.contains("sr-only") && e.textContent!.trim() && e.scrollWidth > e.clientWidth + 1)
    .map((e) => e.textContent!.trim());
  const spill = [...strip.querySelectorAll(".bw-score, .bw-backers, .bw-coins")].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent!.trim());
  const boxes = [...strip.querySelectorAll(".bw-score, .bw-backers, .bw-coins, .bw-lang")].map((e) => e.getBoundingClientRect());
  const over = boxes.filter((b, i) => i > 0 && b.left < boxes[i - 1]!.right - 0.5).length;
  const off = [...strip.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length;
  return { cut, spill, over, off };
});

test.describe("the headline on All Wales (cold playtest 11)", () => {
  test.skip(!BOARDS.includes("wales"), "All Wales is not built");
  const model = walesModel();
  // doing nothing to 2029: backing has fallen since the start in this game
  const fallen = idleTo(model, 4, 2029);

  for (const lang of ["en", "cy"] as const) {
    for (const width of [1280, 1440]) {
      test(`the strip keeps every word whole and says why backing fell, ${lang} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 1280 ? 800 : 900 });
        await resume(page, fallen, lang);
        await expect(page.getByTestId("bw-headline")).toBeVisible({ timeout: 30_000 });
        // must fix 9: the first fall says why on the chip itself
        await expect(page.getByTestId("bw-backers-why")).toBeVisible();
        // must fix 8: against doing nothing, beside Left for 2050, once autopilot has been played
        await expect(page.getByTestId("bw-head-nothing")).toBeVisible({ timeout: 10_000 });
        // must fix 6: nothing cut, nothing spilt, nothing on top of its neighbour or off the edge
        expect(await cutWords(page)).toEqual({ cut: [], spill: [], over: 0, off: 0 });
      });
    }
  }

  test("the end leads with doing nothing when it was beaten, names the future and shows the working", async ({ page }) => {
    const end = playForTest(model, 20, model.starts[20 % model.starts.length]!.id);
    expect(end.phase).toBe("ended");
    await resume(page, end, "en");
    await expect(page.getByTestId("be-verdict")).toBeVisible({ timeout: 60_000 });
    const sc = scores(model, end);
    const future = model.futures.find((f) => f.id === end.future)!;
    await expect(page.getByTestId("be-future")).toContainText(future.name.en);
    // the working: each sum from the two figures shown at the top
    const left = await page.getByTestId("be-left").textContent();
    expect(left).toBe(sc.left.toFixed(1));
    await page.getByTestId("be-count-open").click();
    const working = page.getByTestId("be-working");
    await expect(working).toContainText(`${left} less ${sc.start.toFixed(1)}`);
    await expect(working.locator("li")).toHaveCount(3);
    // the verdict line agrees with the boxes under it: a "but" only when ahead of doing nothing
    const band = (await page.getByTestId("be-band").textContent()) ?? "";
    const vsNothing = (await page.getByTestId("be-vs-nothing").locator(".be-score-mid").textContent()) ?? "";
    if (band.includes("better than doing nothing")) expect(vsNothing.startsWith("+")).toBe(true);
  });
});
