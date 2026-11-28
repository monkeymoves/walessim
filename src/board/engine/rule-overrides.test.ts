import { describe, expect, it } from "vitest";
import * as api from "./api";
import { boardFixture } from "./fixture";
import { cleanRules, withRules } from "./rule-overrides";
import { decodeRun, encodeRun, fromBase64Url, toBase64Url } from "./runcode";
import { playGame } from "./test-play";
import { newBoard } from "./clock";
import type { BoardModel } from "./types";

/** The fixture with one param fixed (not a dial), as many real params are. */
function withFixed(model: BoardModel): BoardModel {
  const m = structuredClone(model);
  m.rules.find((r) => r.id === "B1")!.params["carry_max"]!.adjustable = false;
  return m;
}

describe("the board's dials: a game's own rules", () => {
  const model = boardFixture();

  it("keep only adjustable params, held to their ranges, and drop a value equal to its default", () => {
    const m = withFixed(model);
    expect(cleanRules(m, {
      "B1.base_per_year": 9, "B1.growth_per_year": 0.1, "B1.carry_max": 3, "B1.opening": 6,
      "B1.nothing": 1, "Z9.base_per_year": 1, nonsense: 2, "G1.fairness_share": Number.NaN,
    })).toEqual({ "B1.base_per_year": 4, "B1.growth_per_year": 0.25 });
    expect(cleanRules(m, undefined)).toEqual({});
  });

  it("leave a game on the defaults as before: no rules in its state, byte equal to a game given none", () => {
    for (const g of [1, 7, 23]) {
      const plain = playGame(model, g, "warm-homes").state;
      const asked = playGame(model, g, "warm-homes", 2, { "B1.opening": 6, "B1.carry_max": 2 }).state;
      expect(plain.rules).toBeUndefined();
      expect(JSON.stringify(asked)).toBe(JSON.stringify(plain));
    }
  });

  it("play a game on its changed rules, and a run code replays the same rules to a byte equal state", () => {
    const rules = { "B1.base_per_year": 4, "B1.opening": 8 };
    for (const g of [2, 11, 30]) {
      const changed = playGame(model, g, "warm-homes", 2, rules).state;
      const plain = playGame(model, g, "warm-homes").state;
      expect(changed.rules).toEqual(rules);
      expect(JSON.stringify(changed.projects)).not.toBe(JSON.stringify(plain.projects));
      const code = encodeRun(changed);
      expect(code).not.toBe(encodeRun({ ...changed, rules: undefined }));
      expect(JSON.stringify(decodeRun(model, code))).toBe(JSON.stringify(changed));
    }
  });

  it("start with the changed coins from the first step", () => {
    expect(newBoard(model, 3, "warm-homes", { "B1.opening": 8 }).coins - newBoard(model, 3, "warm-homes").coins).toBe(2);
  });

  it("are read by every API call on that game, never by another game", () => {
    const rules = { "G1.fairness_share": 0.1 };
    const s = api.newBoard(model, 4, "warm-homes", rules);
    const plain = api.newBoard(model, 4, "warm-homes");
    expect(api.scores(model, s).result).not.toBeCloseTo(api.scores(model, plain).result, 6);
    expect(api.scores(model, plain)).toEqual(api.scores(model, api.newBoard(model, 4, "warm-homes")));
    expect(api.ruledModel(model, s).rules.find((r) => r.id === "G1")!.params["fairness_share"]!.default).toBe(0.1);
  });

  it("never change the model passed in", () => {
    const before = JSON.stringify(model);
    const ruled = withRules(model, { "B1.base_per_year": 2 });
    expect(JSON.stringify(model)).toBe(before);
    expect(ruled).not.toBe(model);
    expect(withRules(model, { "B1.base_per_year": 2 })).toBe(ruled);
    expect(withRules(model, {})).toBe(model);
  });

  it("still open a run code from before the dials (eight parts)", () => {
    const s = playGame(model, 5, "warm-homes").state;
    const code = encodeRun(s);
    expect((JSON.parse(fromBase64Url(code.slice(3))) as unknown[]).length).toBe(8);
    expect(JSON.stringify(decodeRun(model, code))).toBe(JSON.stringify(s));
    expect(() => decodeRun(model, `b3.${toBase64Url(JSON.stringify([3, model.game.board, model.meta.hash.slice(0, 8), 1, "warm-homes", 0, [], "", [1]]))}`)).toThrow("could not be read");
  });
});
