// The term report at 1440 by 900 shows the targets for the next election without scrolling (check
// to 2034, blocker 3: "To win" sat under "More below"). Won and lost first elections on All Wales,
// each from a run code one season before the count. SHOT=<path prefix> also saves a screenshot.
import { expect, test, type Page } from "@playwright/test";
import { act, encodeRun, newBoard, options, tick, type BoardState } from "../../src/board/engine/api";
import { STOPS_OFF } from "./board-fresh";
import { firstElection, resumeBoard, walesModel } from "./board-saved";

/** One season before a first election won with law changes to make, nothing built. */
function beforeWin(): string {
  const model = walesModel();
  for (let g = 1; g < 200; g++) {
    let s: BoardState = newBoard(model, g, model.starts[0]!.id);
    for (let i = 0; i < model.game.steps && s.phase === "play"; i++) {
      const r = tick(model, s);
      if (r.report.stops.some((x) => x.kind === "election")) {
        if (r.state.phase === "play" && !r.state.pending.length && r.state.lawChangesLeft > 0) return encodeRun(s);
        break;
      }
      s = r.state;
      while (s.phase === "respond") s = act(model, s, options(model, s).find((o) => o.allowed && o.action.kind === "respond")!.action);
    }
  }
  throw new Error("no game wins its first election with nothing built");
}

/**
 * Step into the election and check the targets come before what each result means, with their
 * first two lines (a council and its build) inside the report's scroller at 1280 by 800 too.
 */
async function targetsInView(page: Page, run: string, shot: string): Promise<void> {
  await resumeBoard(page, run, { prefs: { stepByStep: true, stops: STOPS_OFF } });
  await page.getByTestId("bw-next-season").click();
  await expect(page.getByTestId("bw-term")).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(600);
  if (process.env["SHOT"]) await page.screenshot({ path: `${process.env["SHOT"]}-${shot}.png` });
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    const [targets, means] = await Promise.all([page.getByTestId("bw-targets").boundingBox(), page.getByTestId("bw-election-means").boundingBox()]);
    expect(targets!.y, "the targets come before what each result means").toBeLessThan(means!.y);
    const second = page.getByTestId("bw-targets").locator(".bw-target-look").nth(1);
    const [box, scroller] = await Promise.all([second.boundingBox(), page.locator(".bw-term-scroll").boundingBox()]);
    expect(box!.y + box!.height, `the first council to win and its build sit above the fold at ${size.width}`).toBeLessThanOrEqual(scroller!.y + scroller!.height);
  }
}

test.describe("the term report's targets sit above the fold", () => {
  test.setTimeout(120_000);
  test("after a win", async ({ page }) => targetsInView(page, beforeWin(), "won"));
  test("after a loss", async ({ page }) => targetsInView(page, firstElection(true), "lost"));
});
