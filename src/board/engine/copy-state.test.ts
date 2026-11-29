import { describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { allBots, playGame, random, realEngine, skilled, startFor, type BoardEngine } from "./bots";
import { advance, newBoard } from "./clock";
import { copyState } from "./copy-state";
import { boardFixture } from "./fixture";
import type { BoardModel, BoardState } from "./types";
import { BOARD_IDS } from "../boardIds";

/** Freeze an object and everything inside it, so a change in place throws (modules run in strict mode). */
function deepFreeze(x: unknown): void {
  if (x === null || typeof x !== "object" || Object.isFrozen(x)) return;
  Object.freeze(x);
  for (const v of Object.values(x)) deepFreeze(v);
}

/** Freeze the entries copy-state.ts shares between states: every frame and every ledger record. */
function freezeShared(state: BoardState): BoardState {
  state.history.forEach(deepFreeze);
  state.ledger.forEach(deepFreeze);
  return state;
}

/**
 * The real engine with every state it hands out frozen where copies share it. `advance` stays the
 * real function, so a bot's look ahead still steps in place on a state fresh from `act`
 * (bots-common.ts `runAheadInPlace`), and that path is checked too.
 */
const freezingEngine: BoardEngine = {
  ...realEngine,
  newBoard: (...a) => freezeShared(realEngine.newBoard(...a)),
  act: (...a) => freezeShared(realEngine.act(...a)),
};

/** A whole game with every shared entry frozen; it throws if any code changes one in place. */
const frozenGame = (model: BoardModel, bot: Parameters<typeof playGame>[1], n: number): BoardState =>
  playGame(model, bot, n, startFor(model, n), freezingEngine, freezeShared);

describe("copyState", () => {
  const model = boardFixture();
  const state = advance(model, newBoard(model, 7, model.starts[0]!.id), { maxSteps: 12 }).state;

  it("is the same state, key for key and in the same order", () => {
    expect(JSON.stringify(copyState(state))).toBe(JSON.stringify(state));
  });

  it("shares only the frames and ledger records, never a list or anything else the clock changes", () => {
    const copy = copyState(state);
    expect(copy.history).not.toBe(state.history);
    expect(copy.ledger).not.toBe(state.ledger);
    expect(copy.history[0]).toBe(state.history[0]);
    expect(copy.ledger[0]).toBe(state.ledger[0]);
    expect(copy.councils).not.toBe(state.councils);
    expect(Object.values(copy.councils)[0]).not.toBe(Object.values(state.councils)[0]);
    expect(copy.story).not.toBe(state.story);
    expect(copy.projects).not.toBe(state.projects);
  });

  it("every bot plays whole fixture games without changing a shared frame or ledger record", () => {
    for (const bot of allBots(model)) {
      for (const n of [11, 12]) expect(frozenGame(model, bot, n).phase).toBe("ended");
    }
  });

  // The real boards have rules the fixture lacks (map groups, fresh starts on 22 councils).
  it.each(BOARD_IDS)("Skilled and Random play a whole game on %s without changing one", (board) => {
    const real = assembleBoardModel({ ...readBoardInputs(), board }).model;
    for (const bot of [skilled(), random]) expect(frozenGame(real, bot, 5).phase).toBe("ended");
  }, 120_000);
});
