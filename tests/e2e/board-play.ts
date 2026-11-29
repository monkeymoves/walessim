// Walking a board game in the browser, for the board specs: axe on a screen, start and build,
// settle whatever card or visit is up (first answers, first deal, Carry on), step by step to 2050,
// and the end screen in order with the run code round trip (on a board in groups, read by group).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** axe on the board, soft: serious and critical findings only. */
export async function axe(page: Page, label: string): Promise<void> {
  const res = await new AxeBuilder({ page }).include("[data-testid=board]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  // soft, so one screen's failure is reported without hiding the checks of the screens after it
  expect.soft(serious.map((v) => `${label}: ${v.id} ${v.nodes.length} ${v.nodes[0]?.target}`)).toEqual([]);
}

/** Click a button: nothing on the board may cover it. */
async function activate(page: Page, loc: ReturnType<Page["locator"]>): Promise<void> {
  await loc.click({ timeout: 5000 });
}

export const visible = async (page: Page, id: string) => page.getByTestId(id).first().isVisible().catch(() => false);
export const enabled = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:not([disabled])`);

/** Unfold every build under "Best here" in the open build menu (a no-op when already shown). */
export async function showAllBuilds(page: Page): Promise<void> {
  const fold = page.locator('[data-testid="bw-build-all"][aria-expanded="false"]');
  if (await fold.count()) await fold.click();
}

/** Run to the next moment; if the clock waits on an answer or a deal, go there and take the first one. */
export async function runOn(page: Page): Promise<void> {
  const run = page.getByTestId("bw-run-next");
  if (await run.isEnabled()) { await run.click(); return; }
  await page.getByTestId("bw-needs-chip").click();
  const pick = enabled(page, "bw-respond-pick");
  if (await pick.count()) await pick.first().click();
  else if (await enabled(page, "bw-deal").count()) await enabled(page, "bw-deal").first().click();
}

/** Start a game with the first start, then build one project in a council by its row in the region panel. */
export async function startAndBuild(page: Page, council: RegExp, project: string): Promise<void> {
  await page.getByTestId("bw-go").click();
  await expect(page.getByTestId("bw-clock")).toBeVisible({ timeout: 20_000 });
  await page.locator(".bw-league-row", { hasText: council }).first().click();
  await expect(page.getByTestId("bw-council")).toBeVisible();
  await page.getByTestId("bw-build-here").click();
  await expect(page.getByTestId("bw-build")).toBeVisible();
  await showAllBuilds(page);
  await page.getByTestId(`bw-opt-${project}`).click();
  await enabled(page, "bw-build-it").first().click();
}

/** Settle a place visit: pick (T3 one option, T1 the first three tips, T2 the first three choices), choose, see the grade, go back. */
export async function doVisit(page: Page, checkAxe: boolean): Promise<string | null> {
  await expect(page.getByTestId("bp-visit")).toBeVisible({ timeout: 10_000 });
  // the sheet's body renders a moment after its frame: wait for one kind or the other before telling them apart.
  // On a busy machine a closing sheet can still match "visible" for a frame; if it goes, report no visit and let the loop carry on.
  const body = page.getByTestId("bp-rhondda").or(page.getByTestId("bp-threads")).or(page.locator("[data-testid^=bp-opt-]")).or(page.getByTestId("bp-blocked")).first();
  const shown = await body.waitFor({ state: "visible", timeout: 10_000 }).then(() => true, () => false);
  // an offer that lapsed says why, with Close: leave it and carry on
  if (shown && (await page.getByTestId("bp-blocked").count())) {
    await page.getByTestId("bp-leave").click();
    await expect(page.getByTestId("bp-visit")).toHaveCount(0);
    return null;
  }
  if (!shown) {
    if (!(await page.getByTestId("bp-visit").count())) return null;
    await expect(body).toBeVisible();
  }
  const kind = (await page.getByTestId("bp-rhondda").count()) ? "rhondda" : (await page.getByTestId("bp-threads").count()) ? "threads" : "light";
  if (kind === "rhondda") {
    // the tips' numbered marks on the map: each a 24 pixel target, none on another (Luke's notes, item 7)
    const marks = await page.getByTestId("bp-mark").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as { x: number; y: number; width: number; height: number }));
    expect(marks.length).toBeGreaterThan(0);
    for (const [i, a] of marks.entries()) {
      expect(Math.min(a.width, a.height), `tip mark ${i + 1} is big enough to click`).toBeGreaterThanOrEqual(23.5);
      for (const b of marks.slice(i + 1)) expect(a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5, `tip mark ${i + 1} overlaps another`).toBe(true);
    }
    const tips = page.getByTestId("bp-tip");
    for (const i of [0, 1, 2]) await tips.nth(i).check();
  } else if (kind === "threads") {
    const choices = page.getByTestId("bp-thread");
    for (const i of [0, 1, 2]) await choices.nth(i).check();
  } else {
    await page.locator("[data-testid^=bp-opt-]").first().click();
  }
  if (checkAxe) await axe(page, `place ${kind}`);
  await enabled(page, "bp-choose").click();
  await expect(page.getByTestId("bp-graded")).toBeVisible();
  await expect(page.locator(".bp-stamp")).toBeVisible();
  await page.getByTestId("bp-done").click();
  await expect(page.getByTestId("bp-visit")).toHaveCount(0);
  return kind;
}

/** What a walk through a game has met. `quiet` skips every axe check (a spec about something else). */
export interface Seen { visit: string | null; respond: boolean; term: boolean; axeBoard: boolean; axeTerm: boolean; quiet?: boolean }

/** A walk that checks nothing on the way: no axe, no visit offer taken from a stop card. */
export const quietWalk = (): Seen => ({ visit: "none", respond: false, term: false, axeBoard: true, axeTerm: true, quiet: true });

/** Settle whatever is on screen. Returns true when something was settled. */
export async function settle(page: Page, seen: Seen): Promise<boolean> {
  if (await visible(page, "bp-visit")) { const kind = await doVisit(page, !seen.quiet); if (seen.visit === null && kind) seen.visit = kind; return true; }
  if (await visible(page, "bw-respond")) {
    await activate(page, enabled(page, "bw-respond-pick").first());
    seen.respond = true;
    return true;
  }
  if (await visible(page, "bw-deals")) { await activate(page, enabled(page, "bw-deal").first()); return true; }
  if (await visible(page, "bw-term")) {
    if (!seen.axeTerm) { await axe(page, "term report"); seen.axeTerm = true; }
    seen.term = true;
    await activate(page, enabled(page, "bw-term-on"));
    return true;
  }
  if (await visible(page, "bw-stop")) {
    if (!seen.visit && (await page.getByTestId("bw-stop-visit").count())) {
      // a visit offer is a choice: the needs-you outline goes round Go and visit with Carry on
      await expect(page.getByTestId("bw-needs")).toHaveAttribute("data-needs-on", "answers");
      const ring = (await page.getByTestId("bw-needs").boundingBox())!;
      const both = (await page.locator('[data-needs="visit-offer"]').boundingBox())!;
      expect(Math.abs(ring.x + 3 - both.x) + Math.abs(ring.y + 3 - both.y)).toBeLessThan(4);
      await page.screenshot({ path: test.info().outputPath("visit-offer.png") });
      await activate(page, page.getByTestId("bw-stop-visit"));
    } else await activate(page, page.getByTestId("bw-stop-on").first());
    return true;
  }
  if (await visible(page, "bw-settings")) { await page.keyboard.press("Escape"); return true; }
  return false;
}

/** Step by step to 2050: settle what is on screen, else "Run to the next moment". */
export async function stepToEnd(page: Page, seen: Seen): Promise<void> {
  for (let guard = 0; guard < 400; guard++) {
    if (await visible(page, "bw-end")) return;
    if (await settle(page, seen)) continue;
    if (!seen.axeBoard) { await axe(page, "board"); seen.axeBoard = true; }
    // the place may wait in the council panel when its stop is off
    const ask = page.locator(".bw-council button", { hasText: /visit|ymweld/i });
    if (!seen.visit && (await ask.count())) {
      await ask.first().click({ timeout: 3000 }).catch(() => undefined);
      continue;
    }
    const run = enabled(page, "bw-run-next");
    if (await run.count()) await run.click({ timeout: 3000 }).catch(() => undefined);
    else await enabled(page, "bw-next-season").click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(60);
  }
  throw new Error("the board did not reach 2050");
}

/** The end screen in its order, and the run code round trip. On a board in groups, the record and Then and now read by group. */
export async function checkEnd(page: Page, lang: "en" | "cy", board: string): Promise<void> {
  const end = page.getByTestId("bw-end");
  await expect(end).toBeVisible();
  const order = ["be-verdict", "be-lapse", "be-name", "be-chapters", "be-thennow", "be-letter", "be-notbuilt", "be-count", "be-run"];
  const tops: number[] = [];
  for (const id of order) {
    await expect(page.getByTestId(id)).toBeVisible();
    tops.push((await page.getByTestId(id).boundingBox())!.y);
  }
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);
  await expect(page.locator(".be-chapter")).toHaveCount(6);
  await expect(page.getByTestId("be-name").locator("h1")).not.toBeEmpty();
  // the result is at the top, shown without a click (playtest 8, must-fix 1): the verdict, both
  // scores and the record; the count below only explains how it was worked out
  await expect(page.getByTestId("be-band")).toBeVisible();
  await expect(page.getByTestId("be-record")).toBeVisible();
  if (board === "wales") {
    // five groups, never 22 rows; each opens on its councils
    const groups = page.getByTestId("be-record-groups").locator("li[data-group]");
    await expect(groups).toHaveCount(5);
    await groups.first().locator("summary").click();
    await expect(groups.first().locator(".be-group-councils li").first()).toBeVisible();
    await expect(page.getByTestId("be-thennow-groups").locator("li[data-group]")).toHaveCount(5);
    await expect(page.getByTestId("be-record-elections")).toContainText(lang === "en" ? "By group:" : "Fesul grŵp:");
  } else {
    await expect(page.getByTestId("be-record-groups")).toHaveCount(0);
    await expect(page.getByTestId("be-thennow-groups")).toHaveCount(0);
  }
  // a game on the normal rules carries no changed rules mark
  await expect(page.getByTestId("be-changed")).toHaveCount(0);
  await page.getByTestId("be-count-open").click();
  await expect(page.getByTestId("be-found")).toContainText(/1/);
  await axe(page, "end");
  // the run code: open the same code, see the same game; an old code gets the plain line
  const code = await page.getByTestId("be-code").inputValue();
  expect(code).toMatch(/^b3\./);
  const name = await page.getByTestId("be-name").locator("h1").textContent();
  await page.getByTestId("be-paste").fill(code);
  await page.getByTestId("be-open").click();
  await expect(page.locator(".be-opened")).toBeVisible();
  await expect(page.getByTestId("be-code")).toHaveValue(code);
  await expect(page.getByTestId("be-name").locator("h1")).toHaveText(name ?? "");
  await page.getByTestId("be-back").click();
  await expect(page.locator(".be-opened")).toHaveCount(0);
  await page.getByTestId("be-paste").fill("b1.WzEsIngiXQ");
  await page.getByTestId("be-open").click();
  await expect(page.getByTestId("be-code-error")).toHaveText(lang === "en" ? "This code is from an older version of the game." : "Mae'r cod hwn o fersiwn hŷn o'r gêm.");
  // a saved run comes back to the end after a reload
  await page.reload();
  await expect(page.getByTestId("bw-resume")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("bw-resume").click();
  await expect(page.getByTestId("be-code")).toHaveValue(code);
}
