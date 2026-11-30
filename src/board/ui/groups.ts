/**
 * The map groups of a board (v3-wales.md section 2): on All Wales the 22 councils read as five
 * groups, North West, North East, Mid, South West and South East, so the player watches five
 * things, not 22. A board lists its groups as data (`game.map_groups`, each group's councils in
 * `game.areas`); a board with none (the South East) reads whole and has no group strip.
 *
 * Pure: model and state in, what each chip says out. Tested over whole games in groups.test.ts.
 */
import type { AreaId, BoardModel, BoardState, CouncilCode, MeasureId, Text } from "../engine/api";
import { groupCounts, MEASURE_IDS, partsBehind } from "../engine/api";
import { backersNow } from "./electionTargets";
import type { NeedsTarget } from "./clock/waiting";

export interface MapGroup {
  id: AreaId;
  name: Text;
  councils: CouncilCode[];
}

/** The board's map groups in display order, each with its councils. Empty on a board without groups. */
export function groupsOf(model: BoardModel): MapGroup[] {
  return (model.game.map_groups ?? []).map((g) => ({ id: g.id, name: g.name, councils: [...(model.game.areas?.[g.id] ?? [])] }));
}

/** The group a council sits in, or null on a board without groups. */
export function groupOf(model: BoardModel, code: CouncilCode): MapGroup | null {
  return groupsOf(model).find((g) => g.councils.includes(code)) ?? null;
}

/** True when the board reads in groups (All Wales). */
export const hasGroups = (model: BoardModel): boolean => groupsOf(model).length > 0;

/** The council a build's site counts for: the council, or a link's first end on the board. */
export function siteCouncilOf(model: BoardModel, site: { council?: CouncilCode; link?: string }): CouncilCode | null {
  if (site.council !== undefined) return site.council;
  const l = model.links.find((x) => x.id === site.link);
  if (!l) return null;
  return model.game.councils.includes(l.from) ? l.from : model.game.councils.includes(l.to) ? l.to : null;
}

/**
 * Councils the clock waits on the player for now: only what the needs-you outline names
 * (./clock/waiting.ts `waitingOn`), so a visit or deal left pending while time runs marks nothing
 * (check to 2034, blocker 3). An event names its councils, the deals theirs, a card or visit its council.
 */
export function waitingCouncils(state: BoardState, target: NeedsTarget | null, stopCouncil: CouncilCode | null = null): CouncilCode[] {
  if (!target) return [];
  const out = new Set<CouncilCode>();
  const want = target.kind === "answers" ? target.of : target.kind;
  for (const p of state.pending) {
    if (p.kind === "respond" && want === "event") p.councils.forEach((c) => out.add(c));
    else if (p.kind === "deal" && want === "deal") p.choices.forEach((c) => out.add(c.council));
  }
  if (stopCouncil && (want === "visit" || want === "carryOn")) out.add(stopCouncil);
  return [...out];
}

export interface GroupChip {
  group: MapGroup;
  /** Councils in the group that back you now (live backing, rule P4), and how many it has. */
  backing: number;
  of: number;
  /** The part backs you: councils holding more than half its people do (ADR 0020). */
  backs: boolean;
  /** The part is one of those furthest behind, which the fair share of the result counts (G1 `lowest_groups`). */
  behind: boolean;
  /** The measure the group is lowest on (people weighted over its councils), and its value out of 10. */
  lowest: { measure: MeasureId; value: number };
  /** Builds under way in the group. */
  building: number;
  /** The thing the clock waits on the player for is in the group. */
  waiting: boolean;
}

/** People weighted mean of a measure over some councils. */
function groupMean(state: BoardState, councils: CouncilCode[], m: MeasureId): number {
  let sum = 0, pop = 0;
  for (const code of councils) {
    const c = state.councils[code];
    if (!c) continue;
    sum += c.measures[m] * c.pop;
    pop += c.pop;
  }
  return pop ? sum / pop : 0;
}

/** What each chip in the group strip says, in group order. */
export function groupChips(model: BoardModel, state: BoardState, target: NeedsTarget | null = null, stopCouncil: CouncilCode | null = null): GroupChip[] {
  const backers = new Set(backersNow(model, state).backers);
  const waiting = new Set(waitingCouncils(state, target, stopCouncil));
  const building = state.projects.filter((p) => p.status === "building").map((p) => siteCouncilOf(model, p.site));
  const backs = new Set(groupCounts(model, [...backers]).filter((g) => g.backs).map((g) => g.id));
  const behind = new Set(partsBehind(model, state));
  return groupsOf(model).map((group) => {
    const lowest = MEASURE_IDS.map((measure) => ({ measure, value: groupMean(state, group.councils, measure) }))
      .reduce((a, b) => (b.value < a.value - 1e-9 ? b : a));
    return {
      group,
      backing: group.councils.filter((c) => backers.has(c)).length,
      of: group.councils.length,
      backs: backs.has(group.id),
      behind: behind.has(group.id),
      lowest,
      building: building.filter((c) => c !== null && group.councils.includes(c)).length,
      waiting: group.councils.some((c) => waiting.has(c)),
    };
  });
}

/** Councils listed by group, for the election card, the term report and the laws sheet. A board without groups gives one group of every council. */
export function byGroup<T extends { code: CouncilCode }>(model: BoardModel, rows: readonly T[]): { group: MapGroup | null; rows: T[] }[] {
  const groups = groupsOf(model);
  if (!groups.length) return [{ group: null, rows: [...rows] }];
  return groups.map((group) => ({ group, rows: rows.filter((r) => group.councils.includes(r.code)) })).filter((g) => g.rows.length > 0);
}
