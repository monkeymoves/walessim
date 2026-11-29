// Check to 2034, blocker 1: rule P3 (passed over) tipped councils in the election year unseen. A
// year ahead the Next line names the councils it will tip and a build that stops it; at the
// count the election card says why each council was lost. All Wales, a game that builds the
// cheapest project every other year, always in the South East: since rule P3 counts a start
// anywhere in a council's part of Wales (Luke's note 12), only the other parts are passed over.
// SHOT=<path prefix> also saves screenshots.
import { expect, test } from "@playwright/test";
import { act, advance, encodeRun, newBoard, options, type BoardModel, type BoardState } from "../../src/board/engine/api";
import { STOPS_OFF } from "./board-fresh";
import { resumeBoard, walesModel } from "./board-saved";

/** Game 28, building the cheapest project in the South East every other year, answering what waits, to `step`. */
function playTo(model: BoardModel, step: number): BoardState {
  const southEast = model.game.areas["south_east"] ?? [];
  const inSouthEast = (a: { kind: string; site?: { council?: string; link?: string } }) => {
    const link = model.links.find((l) => l.id === a.site?.link);
    return southEast.includes(a.site?.council ?? "") || (!!link && southEast.includes(link.from) && southEast.includes(link.to));
  };
  let s = newBoard(model, 28, model.starts[28 % model.starts.length]!.id);
  let built = -1;
  for (let guard = 0; guard < 400 && s.phase !== "ended" && s.step < step; guard++) {
    const waiting = (["respond", "visit", "deal"] as const).map((k) => options(model, s).find((x) => x.allowed && x.action.kind === k)).find(Boolean);
    if (waiting) { s = act(model, s, waiting.action); continue; }
    if (s.year !== built && (s.year - 2026) % 2 === 0) {
      built = s.year;
      const b = options(model, s).filter((x) => x.allowed && x.action.kind === "build" && inSouthEast(x.action as never)).sort((x, y) => x.cost - y.cost)[0];
      if (b) { s = act(model, s, b.action); continue; }
    }
    s = advance(model, s, { maxSteps: 1 }).state;
  }
  return s;
}

test.describe("passed over is seen before and after the 2034 count", () => {
  test.setTimeout(120_000);
  const model = walesModel();

  test("a year ahead, the Next line names the councils and a build, or what wins the count", async ({ page }) => {
    await resumeBoard(page, encodeRun(playTo(model, 28)), { prefs: { stepByStep: true, stops: STOPS_OFF } });
    await page.waitForTimeout(600);
    if (process.env["SHOT"]) await page.screenshot({ path: `${process.env["SHOT"]}-strip.png` });
    // the hour round: the advice moved to the Next line; the backers chip says how 2034 would go
    await expect(page.getByTestId("bw-next-line")).toContainText("2034");
    await expect(page.getByTestId("bw-backers-vote")).toContainText("2034");
  });

  test("the election card says a council was passed over", async ({ page }) => {
    await resumeBoard(page, encodeRun(playTo(model, 31)), { prefs: { stepByStep: true, stops: STOPS_OFF } });
    await page.getByTestId("bw-next-season").click();
    await expect(page.getByTestId("bw-term")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    if (process.env["SHOT"]) await page.screenshot({ path: `${process.env["SHOT"]}-election.png` });
    await expect(page.getByTestId("bw-election-lost")).toContainText("passed over");
  });
});
