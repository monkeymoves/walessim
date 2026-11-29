/**
 * The payoff when a build starts working (hour round, fun): the ticker's "working now" line and
 * the map's mark say what it means for backing there, from the board now: "Backing there is now
 * 5.3: it backs you." or "Backing there is now 4.6, 0.4 short of backing you." Read with the same
 * rounding as the council list (`backingShown`) and the election targets (`gapShown`). Pure,
 * tested in payoff.test.ts.
 */
import { t } from "./lang";
import type { BoardModel, BoardState, CouncilCode } from "../engine/api";
import { ruleParamOf } from "./rules";
import { gapShown } from "./targetWords";
import { backingShown, num } from "./words";

export function payoffWords(model: BoardModel, state: BoardState | null | undefined, council: CouncilCode | null | undefined): string {
  const backing = council ? state?.councils[council]?.backing : undefined;
  if (backing === undefined) return "";
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  return backing >= at
    ? t("board.payoff.backs", { backing: num(backingShown(backing)) })
    : t("board.payoff.short", { backing: num(backingShown(backing)), gap: num(gapShown(at - backing)) });
}
