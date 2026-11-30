// The board picker on the start (v3-wales.md section 1): every board built is offered, the first
// chosen; picking one loads that board, its own game and its own save; a board holding a saved game
// says so; the picker opens on the board last played. Runs when more than one board is built.
import { expect, test } from "@playwright/test";
import { BOARDS, freshBoard, keyOf } from "./board-fresh";

test.skip(BOARDS.length < 2, "one board built: no picker");

test("the picker offers every board, loads the one picked and keeps each board's game apart", async ({ page }) => {
  const errors = await freshBoard(page, { board: BOARDS[0] });
  const picker = page.getByTestId("bw-picker");
  await expect(picker).toBeVisible();
  for (const id of BOARDS) await expect(page.getByTestId(`bw-board-${id}`)).toBeVisible();
  await expect(page.getByTestId(`bw-board-${BOARDS[0]}`)).toHaveAttribute("aria-checked", "true");
  // keyboard: each tab is a radio the player can reach and press
  await page.getByTestId(`bw-board-${BOARDS[1]}`).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId(`bw-board-${BOARDS[1]}`)).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("bw-go")).toBeVisible();
  // start a game on the second board: it saves under that board's key only
  for (const id of BOARDS) await page.evaluate((k) => localStorage.removeItem(k + "run"), keyOf(id));
  await page.getByTestId("bw-go").click();
  await expect(page.getByTestId("bw-clock")).toBeVisible({ timeout: 30_000 });
  const saved = await page.evaluate((ids) => ids.map((id) => !!localStorage.getItem(id)), BOARDS.map((id) => keyOf(id) + "run"));
  expect(saved).toEqual(BOARDS.map((_, i) => i === 1));
  expect(await page.evaluate((k) => localStorage.getItem(k + "run") ?? "", keyOf(BOARDS[1]!))).toMatch(new RegExp(`^b3\\.${BOARDS[1]}\\.|^b3\\.`));
  // back on the start, the picker opens on the board last played, marked as holding a game
  await page.reload();
  await expect(page.getByTestId(`bw-board-${BOARDS[1]}`)).toHaveAttribute("aria-checked", "true", { timeout: 30_000 });
  await expect(page.getByTestId(`bw-board-saved-${BOARDS[1]}`)).toBeVisible();
  await expect(page.getByTestId(`bw-board-saved-${BOARDS[0]}`)).toHaveCount(0);
  // the first board still opens fresh
  await page.getByTestId(`bw-board-${BOARDS[0]}`).click();
  await expect(page.getByTestId(`bw-board-${BOARDS[0]}`)).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("bw-go")).toBeVisible();
  await expect(page.getByTestId("bw-resume")).toHaveCount(0);
  for (const id of BOARDS) await page.evaluate((k) => localStorage.removeItem(k + "run"), keyOf(id));
  expect(errors).toEqual([]);
});

// Luke's note 19: the saved games list under the picker names each saved game, opens its board and
// deletes it after asking once more, the board on screen included (its Carry on goes too).
test("the saved games list opens a board's game and deletes it after asking", async ({ page }) => {
  const errors = await freshBoard(page, { board: BOARDS[1] });
  for (const id of BOARDS) await page.evaluate((k) => { localStorage.removeItem(k + "run"); localStorage.removeItem(k + "ended"); }, keyOf(id));
  await expect(page.getByTestId("bw-saves")).toHaveCount(0);
  // a game on the second board, then one on the first
  await page.getByTestId("bw-go").click();
  await expect(page.getByTestId("bw-clock")).toBeVisible({ timeout: 30_000 });
  await freshBoard(page, { board: BOARDS[0], go: "clock" });
  await page.reload();
  await expect(page.getByTestId("bw-resume").first()).toBeVisible({ timeout: 30_000 });
  const saves = page.getByTestId("bw-saves");
  await saves.locator("summary").click();
  await expect(saves.locator("summary")).toContainText("(2)");
  await expect(page.getByTestId(`bw-save-${BOARDS[0]}`)).toContainText(/Game \S+, reached/);
  // Delete asks first; Keep it leaves the game
  await page.getByTestId(`bw-save-delete-${BOARDS[1]}`).click();
  await page.getByTestId(`bw-save-keep-${BOARDS[1]}`).click();
  await expect(page.getByTestId(`bw-save-${BOARDS[1]}`)).toBeVisible();
  // another board's game goes, and only its keys
  await page.getByTestId(`bw-save-delete-${BOARDS[1]}`).click();
  await page.getByTestId(`bw-save-yes-${BOARDS[1]}`).click();
  await expect(page.getByTestId(`bw-save-${BOARDS[1]}`)).toHaveCount(0);
  await expect(page.getByTestId(`bw-board-saved-${BOARDS[1]}`)).toHaveCount(0);
  expect(await page.evaluate((k) => [localStorage.getItem(k + "run"), localStorage.getItem(k + "prefs") !== null], keyOf(BOARDS[1]!))).toEqual([null, true]);
  // the board on screen: its Carry on goes, and the list with it
  await page.getByTestId(`bw-save-delete-${BOARDS[0]}`).click();
  await page.getByTestId(`bw-save-yes-${BOARDS[0]}`).click();
  await expect(page.getByTestId("bw-saves")).toHaveCount(0);
  await expect(page.getByTestId("bw-resume")).toHaveCount(0);
  await expect(page.getByTestId("bw-go")).toBeVisible();
  expect(errors).toEqual([]);
});
