/**
 * Changed rules (the rule book's dials for the board, package 19's store `boardRules`): a new game
 * starts on the rules as they stand in the store, and the engine keeps them for good in its state
 * (`state.rules`) and its run code, so a shared code replays the same rules. The bots and the
 * balance script never come here: they always play the defaults.
 *
 * The engine is the one judge of what a game may carry (`cleanRules`) and of the model a game plays
 * on (`ruledModel`); this file only words them for the screens. Tested in ruleChanges.test.ts.
 */
import type { BoardModel, BoardState, RuleOverrides } from "../engine/api";
import { cleanRules, ruledModel } from "../engine/api";

export type { RuleOverrides };

/** The changed rules a game was started with (empty for the default rules). */
export const gameOverrides = (state: Pick<BoardState, "rules"> | null | undefined): RuleOverrides => ({ ...(state?.rules ?? {}) });

export interface RuleChange {
  key: string;
  rule: string;
  param: string;
  value: number;
  default: number;
}

/** Each change a set of overrides would make to a game on the model as built, as the engine keeps it, in key order. */
export function ruleChanges(model: BoardModel, overrides: Readonly<Record<string, unknown>>): RuleChange[] {
  return Object.entries(cleanRules(model, overrides)).map(([key, value]) => {
    const dot = key.indexOf(".");
    const rule = key.slice(0, dot), param = key.slice(dot + 1);
    return { key, rule, param, value, default: model.rules.find((r) => r.id === rule)!.params[param]!.default };
  });
}

/** The model the screens read for a game: its own rules (`gameOverrides`) over the model's defaults; the model as built when there are none. */
export const rulesModel = (model: BoardModel, rules: RuleOverrides): BoardModel => ruledModel(model, { rules });
