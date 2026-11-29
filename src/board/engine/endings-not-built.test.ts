// Doing nothing so far (cold playtest 11, must fix 8): the top strip's "against doing nothing" and
// the end screen's doing nothing read one autopilot game, so they agree, and doing nothing played
// against itself reads level all game, over several game numbers and starts.
import { describe, expect, it } from "vitest";
import { boardFixture } from "./fixture";
import { autopilot, playGame } from "./bots";
import { newBoard } from "./clock";
import { scores } from "./score";
import { autopilotScores, nothingSoFar } from "./endings-not-built";
import type { BoardState } from "./types";

const model = boardFixture();
const GAMES = [3, 17, 42, 91];

describe("doing nothing so far", () => {
  it("starts at the 2026 board's Left for 2050", () => {
    for (const g of GAMES) {
      const s = newBoard(model, g, model.starts[g % model.starts.length]!.id);
      expect(nothingSoFar(model, s)).toBeCloseTo(scores(model, s).left, 9);
    }
  });

  it("is level with a game that does nothing, at every stop and at the end, where the end screen agrees", () => {
    for (const g of GAMES) {
      const start = model.starts[g % model.starts.length]!.id;
      const seen: BoardState[] = [];
      const end = playGame(model, autopilot, g, start, undefined, (s) => seen.push(s));
      for (const s of seen) expect(nothingSoFar(model, s), `game ${g} step ${s.step}`).toBeCloseTo(scores(model, s).left, 9);
      expect(nothingSoFar(model, end)).toBeCloseTo(scores(model, end).left, 9);
      expect(autopilotScores(model, end).left).toBeCloseTo(nothingSoFar(model, end), 9);
    }
  });

  it("does not change the state it is asked about", () => {
    const s = newBoard(model, 5, model.starts[0]!.id);
    const copy = JSON.stringify(s);
    nothingSoFar(model, s);
    expect(JSON.stringify(s)).toBe(copy);
  });
});
