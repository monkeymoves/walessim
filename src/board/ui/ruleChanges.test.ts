/**
 * Changed rules for the board's screens (./ruleChanges.ts): only real changes count, each kept
 * inside its range, the screens' model carries them with the base model's hash, and a game
 * started on them carries them in its state and its run code, over whole games.
 */
import { describe, expect, it } from "vitest";
import { boardFixture, decodeRun, encodeRun, newBoard } from "../engine/api";
import { playForTest } from "./testPlay";
import { gameOverrides, ruleChanges, rulesModel } from "./ruleChanges";

const model = boardFixture();
/** One adjustable param with a range, to change. */
const dial = (() => {
  for (const r of model.rules) for (const [name, p] of Object.entries(r.params ?? {})) {
    if (p.min !== undefined && p.max !== undefined && p.max > p.min && p.adjustable) return { key: `${r.id}.${name}`, rule: r.id, name, p };
  }
  throw new Error("the fixture has no adjustable param");
})();

describe("changed rules", () => {
  it("count only real changes to known params, kept inside each range", () => {
    expect(ruleChanges(model, {})).toEqual([]);
    expect(ruleChanges(model, { [dial.key]: dial.p.default, "ZZ.nothing": 3 })).toEqual([]);
    const [c] = ruleChanges(model, { [dial.key]: dial.p.max + 100 });
    expect(c).toMatchObject({ key: dial.key, value: dial.p.max, default: dial.p.default });
  });

  it("give the screens the model with the game's changes in, under the same hash", () => {
    expect(rulesModel(model, gameOverrides(null))).toBe(model);
    expect(rulesModel(model, gameOverrides(newBoard(model, 1, model.starts[0]!.id)))).toBe(model);
    const changed = rulesModel(model, gameOverrides(newBoard(model, 1, model.starts[0]!.id, { [dial.key]: dial.p.max })));
    expect(changed.rules.find((r) => r.id === dial.rule)!.params[dial.name]!.default).toBe(dial.p.max);
    expect(changed.meta.hash).toBe(model.meta.hash);
    // the base model is left as it was
    expect(model.rules.find((r) => r.id === dial.rule)!.params[dial.name]!.default).toBe(dial.p.default);
  });

  it("read no changes from a game on the default rules", () => {
    const s = playForTest(model, 3);
    expect(gameOverrides(s)).toEqual({});
    expect(gameOverrides(null)).toEqual({});
  });

  it("start a game on the changes, which its run code keeps", () => {
    for (const n of [7, 8, 9]) {
      const s = newBoard(model, n, model.starts[0]!.id, { [dial.key]: dial.p.max });
      expect(gameOverrides(s)).toEqual({ [dial.key]: dial.p.max });
      expect(ruleChanges(model, gameOverrides(s)).map((c) => c.key)).toEqual([dial.key]);
      expect(gameOverrides(decodeRun(model, encodeRun(s)))).toEqual({ [dial.key]: dial.p.max });
    }
  });
});
