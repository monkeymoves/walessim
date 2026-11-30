/**
 * The laws preview never says one thing in the count and another in the result (cold recheck,
 * new 3: "12 of 22 now, 12 after" above "you would lose after"). Over whole bot games on each real
 * board: the people share now and after is the engine's own, it shows on the side of the win line
 * the result is on, and the line and the ask both give it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BoardModel } from "../engine/api";
import { act } from "../engine/api";
import { acceptBoardModel } from "../model";
import { backersNow, p4 } from "./electionTargets";
import { t } from "./lang";
import { flipWords, lawCost, peopleShown } from "./lawCost";
import { statesForTest } from "./testStates";
import { councilName, nameIdsFrom, num } from "./words";
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));

describe.each(BOARDS)("the laws preview on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  const states = [...statesForTest(model, 2026), ...statesForTest(model, 913, model.starts.at(-1)!.id)].filter((s) => s.phase !== "ended");

  it("gives the people share now and after, on the same side of the line as the result", () => {
    const line = p4(model).winShare * 100;
    let checked = 0;
    for (const s of states) {
      for (const law of model.laws) {
        const pass = !s.laws.includes(law.id);
        const c = lawCost(model, s, law.id, pass);
        if (!c) continue;
        const after = act(model, { ...s, lawChangesLeft: Math.max(1, s.lawChangesLeft) }, { kind: "law", law: law.id, pass });
        expect(c.peopleNow).toBeCloseTo(backersNow(model, s).peopleShare, 9);
        expect(c.peopleAfter).toBeCloseTo(backersNow(model, after).peopleShare, 9);
        for (const [share, result] of [[c.peopleNow, c.resultNow], [c.peopleAfter, c.resultAfter]] as const) {
          const shown = peopleShown(model, share, result);
          // a loss on parts (ADR 0020) can hold more than half the people: it shows as it is
          const under = result === "lost" && share * 100 <= line;
          expect(under ? shown <= line : shown > line, `${law.id} at ${s.step}: ${share} shown ${shown}, ${result}`).toBe(true);
        }
        const vars = { now: c.backersNow, after: c.backersAfter, of: model.game.councils.length, peopleNow: num(peopleShown(model, c.peopleNow, c.resultNow)), peopleAfter: num(peopleShown(model, c.peopleAfter, c.resultAfter)) };
        const people = `${vars.peopleNow} in every 100 people now, ${vars.peopleAfter} after`;
        expect(t("boardui.laws.backers", vars)).toContain(people);
        expect(t("boardui.laws.ask.pass", vars)).toContain(people);
        expect(t("boardui.laws.ask.repeal", vars)).toContain(people);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(50);
  }, 60_000);

  it("shows a share just over half as a win and just under as a loss", () => {
    expect(peopleShown(model, 0.503, "win")).toBe(50.3);
    expect(peopleShown(model, 0.497, "lost")).toBe(50);
    expect(peopleShown(model, 0.536, "win")).toBe(54);
  });
});

describe.each(BOARDS)("who a law turns, on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  const states = statesForTest(model, 2026).filter((s) => s.phase !== "ended");

  // check to 2034, blocker 2: a group's count held while Newport stopped backing you, unnamed
  it("names every council that would stop or start backing you, and says nothing when none would", () => {
    let named = 0;
    for (const s of states) {
      for (const law of model.laws) {
        const c = lawCost(model, s, law.id, !s.laws.includes(law.id));
        if (!c) continue;
        const w = flipWords(model, c);
        expect(w.stops === null).toBe(c.lost.length === 0);
        expect(w.starts === null).toBe(c.won.length === 0);
        for (const x of c.lost) expect(w.stops).toContain(councilName(model, x));
        for (const x of c.won) expect(w.starts).toContain(councilName(model, x));
        named += c.lost.length + c.won.length;
      }
    }
    expect(named).toBeGreaterThan(0);
  }, 60_000);
});
