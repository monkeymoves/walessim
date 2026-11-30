/**
 * The end screen on a board with map groups (All Wales: North West, North East, Mid, South West,
 * South East; docs/design/v3-wales.md section 2): your record and then and now read by group, five
 * rows not 22, each group opening on its councils. Pure functions of the model, the frames and the
 * game, so they are tested over whole games; no words are written here. A board without groups
 * gives no rows, and the screen shows every council as before.
 */
import type { BoardModel, CouncilCode, Frame, Text } from "../../engine/api";
import { groupCounts } from "../../engine/api";
import { groupsOf } from "../groups";
import { valueOf, type EndLens } from "./view";

/** One council in a group: how it stood in 2026 and 2050 on a lens (all six measures together by default). */
export interface GroupCouncil { code: CouncilCode; from: number; to: number; delta: number }

/** One group at the end: its councils, how many back you, and its people weighted score then and now. */
export interface GroupEnd {
  id: string;
  name: Text;
  councils: GroupCouncil[];
  /** Councils in the group that back you at the end, and how many it has. */
  backing: number;
  of: number;
  /** The lens's value, weighted by each council's real 2026 people. */
  from: number;
  to: number;
  delta: number;
  /** The council in the group lowest on the lens in 2050. */
  lowest: CouncilCode;
}

/** A council's real 2026 people, for weighting a group (1 when the model lacks it, so a group still has a mean). */
const peopleOf = (model: BoardModel, code: CouncilCode): number => model.councils.find((c) => c.code === code)?.real["pop"] ?? 1;

function weighted(model: BoardModel, frame: Frame, codes: CouncilCode[], by: EndLens): number {
  let sum = 0, pop = 0;
  for (const code of codes) {
    const v = valueOf(frame.councils[code], by);
    if (v === null) continue;
    const w = peopleOf(model, code);
    sum += v * w;
    pop += w;
  }
  return pop ? sum / pop : 0;
}

/**
 * Every group at the end, in the board's order, with its councils by change (largest either way
 * first). `backers`: the councils that back you at the end. `by`: what the scores are of (the
 * Then and now picker). Empty on a board without groups.
 */
export function groupsAtEnd(model: BoardModel, first: Frame, last: Frame, backers: readonly CouncilCode[], by: EndLens = "all"): GroupEnd[] {
  const backs = new Set(backers);
  return groupsOf(model).map((g) => {
    const councils = g.councils.filter((c) => first.councils[c] && last.councils[c]).map((code) => {
      const from = valueOf(first.councils[code], by)!, to = valueOf(last.councils[code], by)!;
      return { code, from, to, delta: to - from };
    });
    const byLow = [...councils].sort((a, b) => a.to - b.to || a.code.localeCompare(b.code));
    councils.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.code.localeCompare(b.code));
    const from = weighted(model, first, g.councils, by), to = weighted(model, last, g.councils, by);
    return {
      id: g.id, name: g.name, councils,
      backing: g.councils.filter((c) => backs.has(c)).length, of: g.councils.length,
      from, to, delta: to - from, lowest: byLow[0]?.code ?? g.councils[0]!,
    };
  });
}

/** How many councils of each group backed you (an election's backers, or the end's): one line per group, the engine's own count. */
export function backingByGroup(model: BoardModel, backers: readonly CouncilCode[]): { id: string; name: Text; n: number; of: number; backs: boolean }[] {
  return groupCounts(model, backers).map((g) => ({ id: g.id, name: g.name, n: g.backers, of: g.councils, backs: g.backs }));
}
