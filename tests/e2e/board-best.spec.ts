// What you did best (cold playtest 11): on the end screen, right under the result, three lines
// from the game's own record; a line about a council rings it on the Then and now maps.
import { expect, test } from "@playwright/test";
import { encodeRun } from "../../src/board/engine/api";
import { playForTest } from "../../src/board/ui/testPlay";
import { freshBoard, keyOf } from "./board-fresh";
import { walesModel } from "./board-saved";

const model = walesModel();
const shot = process.env.BEST_SHOT ?? "after";

test("the end says what you did best, under the result, and a council line rings it on the maps", async ({ page }) => {
  const end = playForTest(model, 20, model.starts[20 % model.starts.length]!.id);
  await freshBoard(page, { board: "wales", lang: "en" });
  await page.evaluate(({ key, code }) => localStorage.setItem(key + "run", code), { key: keyOf("wales"), code: encodeRun(end) });
  await page.reload();
  await page.getByTestId("bw-resume").first().click();
  await expect(page.getByTestId("be-verdict")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("be-verdict").scrollIntoViewIfNeeded();
  // the before shot is the same page with the block hidden: the shared build already carries it
  if (shot === "before") await page.addStyleTag({ content: ".be-best { display: none !important; }" });
  await page.screenshot({ path: `design/shots-build/clear/end-best/${shot}.png` });
  const best = page.getByTestId("be-best");
  await expect(best.locator("li")).toHaveCount(3);
  // it sits above the record, inside the result
  const [b, r] = await Promise.all([best.boundingBox(), page.getByTestId("be-record").boundingBox()]);
  expect(b!.y).toBeLessThan(r!.y);
  const link = best.locator(".be-best-link").first();
  await link.click();
  await expect(page.locator("[data-testid=be-thennow] .be-council.ringed").first()).toBeVisible();
});
