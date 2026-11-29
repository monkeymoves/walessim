// Go again (hour round): right under the result, one line on what to try next time from this
// game's record, a pick of start, and Play again, which starts the new game straight away.
import { expect, test } from "@playwright/test";
import { encodeRun } from "../../src/board/engine/api";
import { playForTest } from "../../src/board/ui/testPlay";
import { freshBoard, keyOf } from "./board-fresh";
import { walesModel } from "./board-saved";

const model = walesModel();

test("the end offers what to try next and Play again under the result, and it starts a game at once", async ({ page }) => {
  const end = playForTest(model, 20, model.starts[20 % model.starts.length]!.id);
  await freshBoard(page, { board: "wales", lang: "en" });
  await page.evaluate(({ key, code }) => localStorage.setItem(key + "run", code), { key: keyOf("wales"), code: encodeRun(end) });
  await page.reload();
  await page.getByTestId("bw-resume").first().click();
  const again = page.getByTestId("be-again");
  await expect(again).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("be-next-try")).toHaveText(/^Next time/);
  // it sits under the result and above the time-lapse, not at the foot of the page
  const [a, v, n] = await Promise.all([again.boundingBox(), page.getByTestId("be-verdict").boundingBox(), page.getByTestId("be-name").boundingBox()]);
  expect(a!.y).toBeGreaterThan(v!.y);
  expect(a!.y).toBeLessThan(n!.y);
  await again.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "design/shots-build/hour/again/after-2-again.png" });
  // this game's start is picked; pick another and go
  await expect(page.getByTestId(`be-again-${end.start}`)).toHaveAttribute("aria-checked", "true");
  const other = model.starts.find((s) => s.id !== end.start)!;
  await page.getByTestId(`be-again-${other.id}`).click();
  await page.getByTestId("bw-again").click();
  await expect(page.getByTestId("bw-end")).toHaveCount(0);
  await expect(page.getByTestId("bw-go")).toHaveCount(0);
  await expect(page.getByTestId("board")).toBeVisible();
});
