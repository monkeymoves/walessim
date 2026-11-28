// The board's rule dials (the rule book's board pages, shared by every board): change a dial, see
// the board game's own badge (not v1's), start a South East game and see it marked, play it to the
// end on the changed value, find the mark and a tally of its own on the end screen, replay its run
// code with the same rules, then put the rules back.
import { expect, test } from "@playwright/test";
import { BOARD_RULES_KEY, freshBoard, keyOf } from "./board-fresh";
import { quietWalk, stepToEnd } from "./board-play";

const KEY = keyOf("southeast");
test("a board dial changes new games of the board, marked from start to end, and its run code replays it", async ({ page }) => {
  test.setTimeout(360_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/llyfr");
  await page.evaluate((k) => { localStorage.setItem("etifeddiaeth.v1.lang", "en"); localStorage.removeItem(k); localStorage.removeItem("etifeddiaeth.v1.overrides"); }, BOARD_RULES_KEY);
  // the dial, on the board's rule page: the strong win line, from 0.667 up
  await page.goto("/#/llyfr/bwrdd/P4");
  await page.reload();
  const dial = page.getByTestId("param-P4.strong_share").locator("input[type=range]");
  await expect(dial).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("board-rule-dials")).toBeVisible();
  await dial.fill("0.72");
  await expect(page.getByTestId("modified-badge-board")).toBeVisible();
  await expect(page.getByTestId("modified-badge-board")).toContainText("board game");
  await expect(page.getByTestId("modified-badge-board")).toContainText("1 setting changed");
  // only the board's: the four-year turns game's badge stays away
  await expect(page.getByTestId("modified-badge")).toHaveCount(0);
  await expect(page).toHaveURL(/boardrules=P4\.strong_share:0\.72/);
  expect(await page.evaluate((k) => localStorage.getItem(k), BOARD_RULES_KEY)).toContain("P4.strong_share");
  // a fixed number has no dial
  await expect(page.getByTestId("param-P4.backs_at").locator("input")).toHaveCount(0);

  // a new game takes the rules, and says so from the start
  await freshBoard(page, { board: "southeast", keepRules: true, forget: ["endings"], prefs: { stepByStep: true, stops: {} } });
  await expect(page.getByTestId("bw-rules-start")).toBeVisible();
  await page.getByTestId("bw-go").click();
  await expect(page.getByTestId("bw-rules-mark")).toBeVisible({ timeout: 30_000 });
  // put the dial back now: the game keeps the rules it started with
  await page.evaluate((k) => localStorage.removeItem(k), BOARD_RULES_KEY);
  await stepToEnd(page, quietWalk());
  const changed = page.getByTestId("be-changed");
  await expect(changed).toBeVisible();
  await expect(changed.locator("li[data-key='P4.strong_share']")).toContainText("0.7");
  // played on the changed value: the record's election rule says 72 in 100
  await expect(page.getByTestId("be-record")).toContainText("72 in 100");
  await page.getByTestId("be-count-open").click();
  await expect(page.getByTestId("be-found")).toContainText("on changed rules");
  expect(await page.evaluate((k) => localStorage.getItem(k + "endings.changed"), KEY)).toBeTruthy();
  expect(await page.evaluate((k) => localStorage.getItem(k + "endings"), KEY)).toBeNull();
  // its run code carries the rules: opened again, the same game on the same rules
  const code = await page.getByTestId("be-code").inputValue();
  const name = await page.getByTestId("be-name").locator("h1").textContent();
  await page.getByTestId("be-paste").fill(code);
  await page.getByTestId("be-open").click();
  await expect(page.locator(".be-opened")).toBeVisible();
  await expect(page.getByTestId("be-name").locator("h1")).toHaveText(name ?? "");
  await expect(page.getByTestId("be-changed").locator("li[data-key='P4.strong_share']")).toBeVisible();
  await page.getByTestId("be-back").click();

  // reset: the book's page of changes puts them back, and the badge goes
  await page.goto("/?boardrules=P4.strong_share:0.72#/llyfr/bwrdd/changed");
  await expect(page.getByTestId("board-changed-page")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("modified-badge-board")).toBeVisible();
  await page.getByTestId("board-changed-page").getByRole("button", { name: "Put the rules back" }).click();
  await expect(page.getByTestId("modified-badge-board")).toHaveCount(0);
  await expect(page).not.toHaveURL(/boardrules=/);
  expect(await page.evaluate((k) => localStorage.getItem(k), BOARD_RULES_KEY)).toBeNull();
  await page.evaluate((k) => { for (const x of ["run", "endings.changed"]) localStorage.removeItem(k + x); }, KEY);
});
