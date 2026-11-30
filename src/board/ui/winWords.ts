/**
 * How an election is won, in words (rule P4): the start sheet's line and the line under the count.
 * On a board with parts (All Wales, ADR 0020) a win needs `win_groups` parts as well as more than
 * half the people, so both say it; elsewhere the plain words stand.
 */
import type { BoardModel } from "../engine/api";
import { t } from "./lang";
import { ruleParamOf } from "./rules";

/** Parts that must back you for a win, or 0 (the engine's groupsForWin, read from the rule card). */
function partsToWin(model: BoardModel): number {
  const of = model.game.map_groups.length;
  return of === 0 ? 0 : Math.min(of, Math.max(0, Math.round(ruleParamOf(model, "P4", "win_groups", 0))));
}

/** The line under an election count and in the backers tip. */
export function howToWin(model: BoardModel): string {
  const parts = partsToWin(model);
  return parts ? t("boardclock.vote.howParts", { parts, of: model.game.map_groups.length }) : t("boardclock.vote.how");
}

/** The start sheet's line on what wins. */
export function startWin(model: BoardModel): string {
  const parts = partsToWin(model);
  return parts ? t("boardclock.start.winParts", { parts, of: model.game.map_groups.length }) : t("boardclock.start.win");
}
