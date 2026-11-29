// How cards stack on the board (hour round, blocker 4): an event card sits under the term and
// election card, the map's hover label steps out while any card is up, and a law change still to
// choose wears the stamp while Carry on steps back. The cards are laid into the stage by hand, so
// the check reads the board's own styles without playing to an election.
import { expect, test } from "@playwright/test";
import { freshBoard } from "./board-fresh";

test("cards stack in the right order and the map label steps out", async ({ page }) => {
  await freshBoard(page, { board: "wales", go: "clock" });
  const seen = await page.evaluate(() => {
    const stage = document.querySelector(".bw-stage")!;
    const add = (html: string) => { const d = document.createElement("div"); d.innerHTML = html; const el = d.firstElementChild as HTMLElement; stage.append(el); return el; };
    const tip = add(`<div class="maptip bw-maptip">tip</div>`);
    const tipBefore = getComputedStyle(tip).display;
    const respond = add(`<div class="bw-respond on-slate">event</div>`);
    const tipUnderEvent = getComputedStyle(tip).display;
    respond.remove();
    const term = add(`<div class="bw-term"><button class="btn btn-tab" data-needs="law">law</button><footer class="bw-term-foot"><button class="btn btn-stamp">on</button></footer></div>`);
    const ev = add(`<div class="bw-respond on-slate">event</div>`);
    const bg = (sel: string) => getComputedStyle(term.querySelector(sel)!).backgroundColor;
    return {
      tipBefore, tipUnderEvent, tipUnderTerm: getComputedStyle(tip).display,
      term: Number(getComputedStyle(term).zIndex), event: Number(getComputedStyle(ev).zIndex),
      law: bg("[data-needs=law]"), carryOn: bg(".btn-stamp"),
      slate: getComputedStyle(document.querySelector(".bw-respond")!).backgroundColor,
    };
  });
  expect(seen.tipBefore, "the map label shows with no card up").not.toBe("none");
  expect(seen.tipUnderEvent, "the map label steps out under an event card").toBe("none");
  expect(seen.tipUnderTerm, "the map label steps out under the term card").toBe("none");
  expect(seen.term, "the term and election card sits over an event card").toBeGreaterThan(seen.event);
  expect(seen.law, "the law change wears the slate stamp").toBe(seen.slate);
  expect(seen.carryOn, "Carry on steps back from the stamp").not.toBe(seen.slate);
});
