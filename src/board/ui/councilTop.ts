/**
 * The council panel's top past its verdict (cold playtest 11: "a long scroll nobody reads"): the one
 * reason it sits under the line, and the one build that helps most here. Pure: model and state in,
 * words out, so councilTop.test.ts checks it over whole games.
 */
import { t, tn } from "./lang";
import type { BoardModel, BoardState, CouncilCode } from "../engine/api";
import { bestBuild, type Holds, liftsHere, liftWords } from "./backingHolds";
import { num, projectName } from "./words";

/** The top of the panel past its verdict: the one reason it sits under the line, and the one build that helps most here. */
export interface CouncilTop {
  /** The largest thing holding backing under the line; null when it backs you or nothing is named. */
  why: string | null;
  /** The best build here: the lever (rule P7) on a council under the line, else what lifts what people here care about most. */
  best: string | null;
}

export function councilTop(model: BoardModel, state: BoardState, code: CouncilCode, holds: Holds | null): CouncilTop {
  const lever = bestBuild(model, state, code);
  const lift = lever ? null : (holds?.lifts ?? liftsHere(model, state, code))[0];
  const best = lever
    ? t(lever.allowed ? "boardui.council.bestLever" : "boardui.council.bestLeverShort", { project: projectName(model, lever.project), cost: tn("boardui.respond.cost", lever.cost), points: num(lever.points), short: lever.short })
    : lift ? liftWords(model, lift) : null;
  return { why: holds?.lines[0] ?? null, best };
}
