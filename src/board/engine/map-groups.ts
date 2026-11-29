/**
 * Map groups (v3-wales.md section 2): on a big board the councils sit in a few groups the player
 * reads at a glance (All Wales: North West, North East, Mid, South West, South East). Each group
 * is an area (`game.areas[id]`), named in `game.map_groups`. A board small enough to read whole
 * has none, and nothing here changes how it plays.
 *
 * Elections by group: a group "backs you" when most of its councils (more than half) do. A strong
 * win needs P4 `strong_share` of the people and, on a board with map groups, backing in every
 * group but P4 `strong_groups_missing` of them (so the most populous group alone never wins well).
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

/** Each map group's count for these backers, in map order. Empty on a board without map groups. */
export function groupCounts(model: BoardModel, backers: readonly CouncilCode[]): GroupCount[] {
  return model.game.map_groups.map((g) => {
    const councils = model.game.areas[g.id] ?? [];
    const n = councils.filter((c) => backers.includes(c)).length;
    return { id: g.id, name: g.name, backers: n, councils: councils.length, most: n * 2 > councils.length };
  });
}

/** Map groups that must back you (most of their councils) for a strong win: all but P4 `strong_groups_missing`. 0 without map groups. */
export function groupsForStrongWin(model: BoardModel): number {
  const n = model.game.map_groups.length;
  if (n === 0) return 0;
  const missing = optParam(model, RULE_IDS.election, "strong_groups_missing") ?? 0;
  return Math.max(0, n - Math.max(0, Math.round(missing)));
}

/** Do enough map groups back you for a strong win? Always true on a board without map groups. */
export function groupsWinWell(model: BoardModel, backers: readonly CouncilCode[]): boolean {
  const need = groupsForStrongWin(model);
  return need === 0 || groupCounts(model, backers).filter((g) => g.most).length >= need;
}
