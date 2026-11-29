/**
 * The extremes have their own endings (Luke's note 5, ADR 0014): a result much worse than 2026 is
 * named by the ending whose `result` condition says much worse (The lost years), much better by the
 * one that says much better (The bright years), and no other band ever falls to either. Whole games
 * over many game numbers on every board, judged on the rules as built and again with the band
 * edges (rule G1) dialled close to 2026, since bands change no state: so the same games reach both
 * extremes, and a later change to the bands, the endings or their order that breaks the mapping is
 * caught. The letter of each comes from a place that moved the band's way, and neither is ever
 * offered as the Wales you did not build.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { autopilot, playGame, random, scatter, skilled, startFor } from "./bots";
import { letterChoices, letterFrom, pickEnding } from "./endings";
import { meanChange } from "./endings-evidence";
import { nearestNotBuilt } from "./endings-not-built";
import { scores } from "./score";
import type { BoardModel, BoardState, EndingDef, ResultBand } from "./types";
import { RULE_IDS } from "./types";
import { BOARD_IDS } from "../boardIds";

const BOARDS = BOARD_IDS;

/** The ending the data names for a band: the first by priority whose only test is that band. */
function endingForBand(model: BoardModel, band: ResultBand): EndingDef | undefined {
  return [...model.endings].sort((a, b) => a.priority - b.priority)
    .find((e) => e.when.length > 0 && e.when.every((c) => c.kind === "result" && c.band === band));
}

const isBandEnding = (e: EndingDef | undefined): boolean => !!e?.when.some((c) => c.kind === "result");

/** The model with G1's band edges moved (the rule book's dials do the same). */
function withBands(model: BoardModel, edges: Record<string, number>): BoardModel {
  return {
    ...model,
    rules: model.rules.map((r) => (r.id !== RULE_IDS.score ? r : {
      ...r, params: { ...r.params, ...Object.fromEntries(Object.entries(edges).map(([k, v]) => [k, { ...r.params[k]!, default: v }])) },
    })),
  };
}

describe.each(BOARDS)("result bands name their endings on %s", (board) => {
  let model: BoardModel;
  let dialled: BoardModel;
  const games: { label: string; state: BoardState }[] = [];
  // A game on 22 councils takes about three times as long, so All Wales plays fewer numbers.
  const NUMBERS = board === "wales" ? [7, 19, 44] : [7, 19, 44, 63, 88, 101];

  beforeAll(() => {
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
    // edges close to 2026, so careless and good games land in both extremes
    dialled = withBands(model, { band_little: 1, band_some: 3, band_much: 4, band_much_better: 10 });
    for (const n of NUMBERS) {
      for (const bot of [autopilot, random, scatter(), skilled()]) games.push({ label: `${bot.id} game ${n}`, state: playGame(model, bot, n, startFor(model, n)) });
    }
  }, 900_000);

  it("has one ending for each extreme band, and none for the others", () => {
    expect(endingForBand(model, "much_worse")?.id).toBe("lost-years");
    expect(endingForBand(model, "much_better")?.id).toBe("bright-years");
    for (const band of ["worse", "little_worse", "same", "little_better", "better"] as const) expect(endingForBand(model, band), band).toBeUndefined();
  });

  for (const rules of ["as built", "with the bands dialled in"] as const) {
    it(`every game's band maps to the ending the data says (${rules})`, () => {
      const m = rules === "as built" ? model : dialled;
      for (const g of games) {
        const band = scores(m, g.state).band;
        const named = pickEnding(m, g.state);
        const want = endingForBand(m, band);
        if (want) expect(named.id, `${g.label}: ${band}`).toBe(want.id);
        else expect(isBandEnding(named), `${g.label}: ${band} named ${named.id}`).toBe(false);
      }
    });
  }

  it("the dialled games reach both extremes, each with its own letters from a place that moved its way", () => {
    const seen = new Set<string>();
    for (const g of games) {
      const built = pickEnding(dialled, g.state);
      if (!isBandEnding(built)) continue;
      seen.add(built.id);
      const sc = scores(dialled, g.state);
      const letters = letterChoices(dialled, g.state, built, sc.lower);
      expect(letters.length, g.label).toBeGreaterThanOrEqual(2);
      for (const l of letters) expect(l.ending, g.label).toBe(built.id);
      const from = letterFrom(dialled, g.state, built);
      const moved = meanChange(g.state, from);
      if (sc.band === "much_worse") expect(moved, `${g.label}: letter from ${from}`).toBeLessThan(0);
      else expect(moved, `${g.label}: letter from ${from}`).toBeGreaterThan(0);
    }
    expect([...seen].sort()).toEqual(["bright-years", "lost-years"]);
  });

  it("is never offered as the Wales you did not build, whatever the band", () => {
    for (const m of [model, dialled]) {
      for (const g of games) {
        const other = nearestNotBuilt(m, g.state, pickEnding(m, g.state));
        expect(isBandEnding(other), `${g.label}: offered ${other.id}`).toBe(false);
      }
    }
  });
});
