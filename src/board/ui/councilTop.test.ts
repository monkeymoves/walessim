/**
 * The council panel's top (cold playtest 11: "a long scroll nobody reads"): over whole games, every
 * council's top names the one build that helps most here whenever one exists, that build is the
 * engine's own lever on a council under the line, the reason is the largest thing holding it under,
 * and each line stays short enough to read at a glance.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { BoardModel } from "../engine/api";
import { councilView } from "../engine/api";
import { acceptBoardModel } from "../model";
import { backingHolds, bestBuild, liftsHere } from "./backingHolds";
import { councilTop } from "./councilTop";
import { statesForTest } from "./testStates";
import { nameIdsFrom, projectName } from "./words";

// All Wales plays many states per test: a whole game's panels take longer than the default
vi.setConfig({ testTimeout: 60_000 });
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe.each(BOARDS)("the council panel's top, on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  // every fourth year of one game, so the test stays quick but sees backing councils and councils under the line
  const states = statesForTest(model, 2026).filter((_, i) => i % 4 === 0);

  it("names the best build, the lever under the line, and the largest reason, in short lines", () => {
    let underWithLever = 0;
    for (const s of states) {
      for (const code of Object.keys(s.councils)) {
        const v = councilView(model, s, code);
        const holds = !v.backs && s.step > 0 ? backingHolds(model, s, code) : null;
        const top = councilTop(model, s, code, holds);
        const lever = bestBuild(model, s, code);
        const lift = (holds?.lifts ?? liftsHere(model, s, code))[0];
        if (lever || lift) expect(top.best, `${code} in ${s.year} has a build that helps`).toBeTruthy();
        else expect(top.best).toBeNull();
        if (lever) {
          underWithLever++;
          expect(top.best).toContain(projectName(model, lever.project));
        }
        expect(top.why).toBe(holds?.lines[0] ?? null);
        if (top.best) expect(words(top.best), top.best).toBeLessThanOrEqual(18);
      }
    }
    expect(underWithLever, "some council under the line has a lever").toBeGreaterThan(0);
  });
});
