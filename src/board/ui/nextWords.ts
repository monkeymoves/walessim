/**
 * The words of the board's Next line (./NextLine.tsx), the one place on the board that says what
 * to do. The election comes first: held now you would lose, the build that wins the first council
 * to bring round (./backingHolds.ts `winLever`); else councils passed over (rule P3) before the
 * count, and the build that stops it (./clock/headway.ts `passedOverAhead`). Otherwise the move
 * that pays, from the road to each branch's keystone (./branchPath.ts `strongestRoad`). Then the
 * coins to spend; coins piled up past IDLE_SHARE of the purse lead the line (check to 2034, blocker 2).
 * Pure, so it is tested over whole games in nextLine.test.ts.
 */
import type { BoardModel, BoardState, CouncilCode, Tier } from "../engine/api";
import { partsBehind, passedOverByGroup, stepsOf } from "../engine/api";
import { t, tn } from "./lang";
import { gateLeft, strongestRoad } from "./branchPath";
import { winLever } from "./backingHolds";
import { passedOverAhead } from "./clock/headway";
import { nextElectionYear } from "./electionTargets";
import { councilMean } from "./mapLinks";
import { ruleParamOf } from "./rules";
import { branchName, councilName, listOf, projectName, tx, whenWords } from "./words";

/**
 * Coins held at this share of the purse (B1 `purse_max`) are idle: the line leads with them. A screen
 * rule. Lowered from a half after the hour round: three players still sat on 18 to 20 of 24.
 */
export const IDLE_SHARE = 0.4;

/** True when the coins held have piled up: IDLE_SHARE of the purse or more. */
export function coinsIdle(model: BoardModel, coins: number): boolean {
  const purse = ruleParamOf(model, "B1", "purse_max", 0);
  return purse > 0 && Math.floor(coins) >= purse * IDLE_SHARE;
}

/** Years after a build starts working in a council before the line may name that council again. */
const FRESH_YEARS = 4;

/** A build is under way in the council, or started working there in the last FRESH_YEARS. */
const builtLately = (model: BoardModel, state: BoardState, code: CouncilCode): boolean =>
  state.projects.some((p) => p.site.council === code && (p.status === "building" || p.readyStep >= state.step - stepsOf(model, FRESH_YEARS)));

/**
 * The council furthest behind: the lowest mean of its measures, as the region list sorts it,
 * skipping councils with a build under way or just working (the hour recheck, blocker 5), unless
 * every council has one. On a board with parts (ADR 0020) the councils of the parts furthest
 * behind come first, since those are the parts the result counts.
 */
export function behindCouncil(model: BoardModel, state: BoardState): CouncilCode | null {
  const parts = partsBehind(model, state);
  const rank = (c: CouncilCode) => { const i = parts.findIndex((g) => model.game.areas[g]?.includes(c)); return i < 0 ? parts.length : i; };
  const ranked = [...model.game.councils].sort((a, b) => rank(a) - rank(b) || councilMean(state, a) - councilMean(state, b));
  return ranked.find((c) => !builtLately(model, state, c)) ?? ranked[0] ?? null;
}

/** The Next line's words for the council furthest behind, naming its part when the result counts that part. */
function behindWords(model: BoardModel, state: BoardState, council: CouncilCode): string {
  const part = partsBehind(model, state).find((g) => model.game.areas[g]?.includes(council));
  const name = part ? model.game.map_groups.find((g) => g.id === part)?.name : undefined;
  return name
    ? t("boardui.next.behindPart", { council: councilName(model, council), part: tx(name) })
    : t("boardui.next.behind", { council: councilName(model, council) });
}

/** What a gate opens: the one project of that tier when there is one, or the tier by name. */
function opensWords(model: BoardModel, branch: string, tier: Tier): string {
  const opened = model.projects.filter((p) => p.branch === branch && p.tier === tier && !p.legacy_of);
  return opened.length === 1 ? tx(opened[0]!.name) : t("boardui.next.bigger", { branch: branchName(model, branch) });
}

/** The election move: the build that wins the count, or that stops councils being passed over before it. */
function electionMove(model: BoardModel, state: BoardState): { words: string; council: CouncilCode } | null {
  const year = nextElectionYear(model, state);
  const lever = year === null ? null : winLever(model, state);
  if (lever && year !== null) return { words: t("boardui.next.toWin", { year, project: projectName(model, lever.build.project), council: councilName(model, lever.code) }), council: lever.code };
  const p = passedOverAhead(model, state);
  if (!p) return null;
  const names = p.councils.map((c) => councilName(model, c));
  // one name and a count past two keeps the line short
  const list = names.length > 2 ? t("boardui.next.andMore", { list: names[0]!, n: names.length - 1 }) : listOf(names);
  const stop = p.build ? t("boardui.next.passedBuild", { project: projectName(model, p.build.project), council: councilName(model, p.build.code) }) : t(passedOverByGroup(model) ? "boardui.next.passedGroup" : "boardui.next.passedNear");
  return { words: `${t("boardui.next.passed", { list, year: p.year })} ${stop}`, council: p.build?.code ?? p.councils[0]! };
}

/** The Next line: its sentence (the move, then the coins to spend, or the idle coins first) and the council it opens, if it names one. */
export function nextMove(model: BoardModel, state: BoardState): { words: string; council: CouncilCode | null } {
  const vote = electionMove(model, state);
  const road = vote ? null : strongestRoad(model, state);
  let move: string, council: CouncilCode | null = null;
  if (vote) {
    ({ words: move, council } = vote);
  } else if (!road) {
    council = behindCouncil(model, state);
    move = council ? behindWords(model, state, council) : t("boardui.next.behind", { council: councilName(model, council) });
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
  if (coinsIdle(model, state.coins)) return { words: `${tn("boardui.next.idle", coins)} ${move}`, council };
  return { words: coins >= 1 ? `${move} ${tn("boardui.build.coins", coins)}` : move, council };
}
