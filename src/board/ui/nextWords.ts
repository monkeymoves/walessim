/**
 * The words of the board's Next line (./NextLine.tsx): the move that pays now, from the road to
 * each branch's keystone (./branchPath.ts `strongestRoad`), then the coins to spend. Coins piled up
 * past half the purse lead the line instead (check to 2034, blocker 2: all three players sat on 12
 * to 20). Pure, so it is tested over whole games in nextLine.test.ts.
 */
import type { BoardModel, BoardState, CouncilCode, Tier } from "../engine/api";
import { t, tn } from "./lang";
import { gateLeft, strongestRoad } from "./branchPath";
import { councilMean } from "./mapLinks";
import { ruleParamOf } from "./rules";
import { branchName, councilName, tx, whenWords } from "./words";

/** Coins held at this share of the purse (B1 `purse_max`) are idle: the line leads with them. A screen rule. */
export const IDLE_SHARE = 0.5;

/** True when the coins held have piled up: half the purse or more. */
export function coinsIdle(model: BoardModel, coins: number): boolean {
  const purse = ruleParamOf(model, "B1", "purse_max", 0);
  return purse > 0 && Math.floor(coins) >= purse * IDLE_SHARE;
}

/** The council furthest behind: the lowest mean of its measures, as the region list sorts it. */
export const behindCouncil = (model: BoardModel, state: BoardState): CouncilCode | null =>
  [...model.game.councils].sort((a, b) => councilMean(state, a) - councilMean(state, b))[0] ?? null;

/** What a gate opens: the one project of that tier when there is one, or the tier by name. */
function opensWords(model: BoardModel, branch: string, tier: Tier): string {
  const opened = model.projects.filter((p) => p.branch === branch && p.tier === tier && !p.legacy_of);
  return opened.length === 1 ? tx(opened[0]!.name) : t("boardui.next.bigger", { branch: branchName(model, branch) });
}

/** The Next line's sentence: the move, then the coins to spend, or the idle coins first. */
export function nextWords(model: BoardModel, state: BoardState): string {
  const road = strongestRoad(model, state);
  let move: string;
  if (!road) {
    move = t("boardui.next.behind", { council: councilName(model, behindCouncil(model, state)) });
  } else if (!road.gate) {
    move = t("boardui.next.keystone", { keystone: tx(road.path.keystone!.name), when: whenWords(model, road.path.lastStart) });
  } else {
    const g = road.gate, branch = road.path.branch.id;
    const opens = opensWords(model, branch, g.tier);
    // a gate on one named project counts the councils (or lines) it works in, as gateWords says it
    const counted = model.projects.filter((p) => p.branch === branch && p.tier === g.from && !p.legacy_of);
    const one = counted.length === 1 ? counted[0]! : null;
    move = one
      ? tn(one.site === "link" ? "boardui.next.lines" : "boardui.next.councils", gateLeft(g), { project: tx(one.name), opens })
      : tn("boardui.next.many", gateLeft(g), { branch: branchName(model, branch), tier: t(`boardui.tierName.${g.from}`), opens });
  }
  const coins = Math.floor(state.coins);
  if (coinsIdle(model, state.coins)) return `${tn("boardui.next.idle", coins)} ${move}`;
  return coins >= 1 ? `${move} ${tn("boardui.build.coins", coins)}` : move;
}
