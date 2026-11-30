/**
 * Map groups (v3-wales.md section 2): on a big board the councils sit in a few groups the player
 * reads at a glance (All Wales: North West, North East, Mid, South West, South East). Each group
 * is an area (`game.areas[id]`), named in `game.map_groups`. A board small enough to read whole
 * has none, and nothing here changes how it plays.
 *
 * Elections by part (ADR 0020): a part "backs you" when councils holding more than half its people
 * do. A win needs P4 `win_groups` parts as well as more than half the people, and a strong win
 * needs every part but P4 `strong_groups_missing` (so the most populous part alone never wins).
 */
import { optParam } from "./rules";
import type { AreaId, BoardModel, CouncilCode, GroupCount } from "./types";
import { RULE_IDS } from "./types";

/** The map group a council is in, or undefined on a board without them. */
export function mapGroupOf(model: BoardModel, code: CouncilCode): AreaId | undefined {
  return model.game.map_groups.find((g) => model.game.areas[g.id]?.includes(code))?.id;
}

/** The other councils in the map groups of `councils` (none on a board without map groups). */
export function groupMates(model: BoardModel, councils: readonly CouncilCode[]): CouncilCode[] {
  const out = new Set<CouncilCode>();
  for (const g of model.game.map_groups) {
    const members = model.game.areas[g.id] ?? [];
    if (councils.some((c) => members.includes(c))) members.forEach((c) => out.add(c));
  }
  councils.forEach((c) => out.delete(c));
  return [...out];
}

/** Rule S5's share felt across the rest of a part of Wales from a build in it (0 off). One home for the engine and the bots. */
export const partShare = (model: BoardModel): number => optParam(model, RULE_IDS.regionShare, "share") ?? 0;

/** Each map group's count for these backers, in map order. Empty on a board without map groups. */
export function groupCounts(model: BoardModel, backers: readonly CouncilCode[]): GroupCount[] {
  const pop = (c: CouncilCode) => model.councils.find((d) => d.code === c)?.real.pop ?? 0;
  return model.game.map_groups.map((g) => {
    const councils = model.game.areas[g.id] ?? [];
    const behind = councils.filter((c) => backers.includes(c));
    const total = councils.reduce((a, c) => a + pop(c), 0);
    const people = total > 0 ? behind.reduce((a, c) => a + pop(c), 0) / total : 0;
    return { id: g.id, name: g.name, backers: behind.length, councils: councils.length, people, backs: people > 0.5 };
  });
}

/** How many parts back you, by people (`groupCounts`). */
export const partsBacking = (model: BoardModel, backers: readonly CouncilCode[]): number =>
  groupCounts(model, backers).filter((g) => g.backs).length;

/** Parts that must back you for a win (P4 `win_groups`, at most every part). 0 without map groups. */
export function groupsForWin(model: BoardModel): number {
  const n = model.game.map_groups.length;
  return n === 0 ? 0 : Math.min(n, Math.max(0, Math.round(optParam(model, RULE_IDS.election, "win_groups") ?? 0)));
}

/** Parts that must back you (by people) for a strong win: all but P4 `strong_groups_missing`. 0 without map groups. */
export function groupsForStrongWin(model: BoardModel): number {
  const n = model.game.map_groups.length;
  if (n === 0) return 0;
  const missing = optParam(model, RULE_IDS.election, "strong_groups_missing") ?? 0;
  return Math.max(0, n - Math.max(0, Math.round(missing)));
}

/** Do enough parts back you for a strong win? Always true on a board without map groups. */
export function groupsWinWell(model: BoardModel, backers: readonly CouncilCode[]): boolean {
  const need = groupsForStrongWin(model);
  return need === 0 || partsBacking(model, backers) >= need;
}

/** Do enough parts back you for a win? Always true on a board without map groups or `win_groups`. */
export function groupsWin(model: BoardModel, backers: readonly CouncilCode[]): boolean {
  const need = groupsForWin(model);
  return need === 0 || partsBacking(model, backers) >= need;
}
