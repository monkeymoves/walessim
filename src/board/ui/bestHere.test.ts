/**
 * "Best here" in the build menu (bestHere.ts, cold playtest 11: a wall of about 28 tickets) over
 * whole bot games on every board: at most three builds a player could make with enough coins, each
 * once, with one short line on why, and a council that asks for something leads with its lever.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { setLang } from "../../i18n";
import type { BoardModel } from "../engine/api";
import { acceptBoardModel } from "../model";
import { bestBuild } from "./backingHolds";
import { BEST_SHOWN, bestHere } from "./bestHere";
import { statesForTest } from "./testStates";
import { nameIdsFrom } from "./words";
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe.each(BOARDS)("Best here, on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  const states = statesForTest(model, 2027).filter((s, i) => s.phase !== "ended" && i % 3 === 0);
  afterAll(() => setLang("en"));

  it("names at most three buildable builds, each once, each with a short why in both languages", () => {
    let shown = 0;
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      for (const s of states) {
        for (const code of model.game.councils) {
          const best = bestHere(model, s, code);
          expect(best.length).toBeLessThanOrEqual(BEST_SHOWN);
          expect(new Set(best.map((b) => b.option.project)).size).toBe(best.length);
          for (const b of best) {
            expect(b.option.action.kind).toBe("build");
            expect(b.option.allowed || b.option.blockers.every((x) => x.kind === "coins")).toBe(true);
            expect(b.why.length, b.option.project).toBeGreaterThan(0);
            expect(b.why).not.toMatch(/[\u2013\u2014]|boardui\./);
            for (const sentence of b.why.split(/[.:]\s/)) expect(words(sentence), b.why).toBeLessThanOrEqual(18);
          }
          shown += best.length;
        }
      }
    }
    expect(shown).toBeGreaterThan(0);
  }, 60_000);

  it("leads with the build the council asks for, when it has one (its lever, bestBuild)", () => {
    setLang("en");
    let levers = 0;
    for (const s of states) {
      for (const code of model.game.councils) {
        const lever = bestBuild(model, s, code);
        if (!lever) continue;
        const first = bestHere(model, s, code)[0];
        if (!first) continue;
        levers++;
        expect(first.option.project, code).toBe(lever.project);
        expect(first.why).toContain("Asked for here");
      }
    }
    expect(levers).toBeGreaterThan(0);
  });
});
