// The board's changed rules: the dials on its rule pages (BoardRule.tsx) write here, and every new
// game of the board, on any board, starts with them (the rule set is shared, ADR 0009). Its own key,
// etifeddiaeth.board.v1.overrides (set and removed singly), and its own address parameter,
// ?boardrules=P4.strong_share:0.7, so a link shares the rules. Kept apart from the game in
// four-year turns (../overrides.ts), so each game's badge counts only its own changes.
//
// It lives in the rule book, not in src/board/, because the book is v1 code and may not import the
// board (src/board/boundaries.test.ts); the board's screens import it from here.
import { createOverrideStore, type DialParam } from "../overrides";

export const BOARD_OVERRIDES_KEY = "etifeddiaeth.board.v1.overrides";
export const BOARD_RULES_URL = "boardrules";

export const boardRules = createOverrideStore({ key: BOARD_OVERRIDES_KEY, urlParam: BOARD_RULES_URL });

/** The least of a compiled board rule the store needs. */
interface RuleParams { id: string; params?: Record<string, Partial<DialParam> & { default: number }> }

/** The board parameter an override key ("P4.strong_share") names, or null. */
export function boardParamOf(rules: readonly RuleParams[], key: string): DialParam | null {
  const dot = key.indexOf(".");
  if (dot <= 0) return null;
  const p = rules.find((r) => r.id === key.slice(0, dot))?.params?.[key.slice(dot + 1)];
  if (!p || p.min === undefined || p.max === undefined) return null;
  return { default: p.default, min: p.min, max: p.max, adjustable: p.adjustable };
}

/** Drop stored board overrides the rules do not accept (unknown, fixed, or out of range). */
export function pruneBoardOverrides(rules: readonly RuleParams[]): string[] {
  return boardRules.prune((k) => boardParamOf(rules, k));
}
