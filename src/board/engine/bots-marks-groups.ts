/**
 * The marks a board with map groups adds to the balance table (v3-wales.md section 4, All Wales):
 * the most populous group first does not win, every group has a lever, and trouble is shared.
 * A board without map groups adds none. The runs of the group bots (`groupFirst`, `groupRescue`)
 * are kept apart from the thirteen bots, so every other row reads the same bots on every board.
 */
import type { RunResult } from "./bots-balance";
import { byBot, median } from "./bots-balance";
import type { Row } from "./bots-marks";
import { groupRescueId } from "./bots-variants";
import type { AreaId, Text } from "./types";

/** A rescued group's lowest council must rise this much by 2050, in this share of runs. */
export const GROUP_LEVER_RISE = 1.5;
export const GROUP_LEVER_SHARE = 0.8;

export interface GroupExtras {
  /** The map groups, in map order. */
  groups: { id: AreaId; name: Text }[];
  /** The group the group-first bot plays (the most people). */
  firstGroup: AreaId;
}

const fmt = (v: number, d = 2): string => (Number.isFinite(v) ? v.toFixed(d) : "n/a");

/** The rows for a board with map groups: `runs` are the thirteen bots', `groupRuns` the group bots'. */
export function groupRows(runs: RunResult[], groupRuns: RunResult[], x: GroupExtras): Row[] {
  const rows: Row[] = [];
  const row = (claim: string, measure: string, value: string, mark: string, pass: boolean | null) => rows.push({ claim, measure, value, mark, pass });
  const name = x.groups.find((g) => g.id === x.firstGroup)?.name.en ?? x.firstGroup;

  const first = byBot(groupRuns, "group-first");
  const gap = median(byBot(runs, "skilled").map((r) => r.result)) - median(first.map((r) => r.result));
  const wellShare = first.length ? first.filter((r) => r.strongWins > 0).length / first.length : NaN;
  const endShare = first.length ? first.filter((r) => r.ending === "two-countries" || r.ending === "city-bedrooms").length / first.length : NaN;
  row(`${name} first does not win`, `Skilled median less ${name} first; its runs with a strong win; in Two countries or City and bedrooms`,
    `${fmt(gap, 1)}; ${fmt(wellShare)}; ${fmt(endShare)}`, ">= 10; 0; > 0.5",
    first.length ? gap >= 10 && wellShare === 0 && endShare > 0.5 : null);

  const levers = x.groups.map((g) => {
    const rs = byBot(groupRuns, groupRescueId(g.id));
    const up = rs.filter((r) => (r.groupLows?.[g.id] ?? NaN) >= GROUP_LEVER_RISE).length;
    return { g, share: rs.length ? up / rs.length : NaN };
  });
  const weakest = [...levers].sort((a, b) => a.share - b.share)[0];
  row("Every group has a lever", `a rescue in each group to 2038: its lowest 2026 council up ${GROUP_LEVER_RISE} or more by 2050, share of runs, weakest group (${weakest?.g.name.en ?? ""})`,
    `${fmt(weakest?.share ?? NaN)} (${levers.map((l) => `${l.g.name.en} ${fmt(l.share)}`).join(", ")})`, `>= ${GROUP_LEVER_SHARE} in every group`,
    levers.every((l) => Number.isFinite(l.share)) ? levers.every((l) => l.share >= GROUP_LEVER_SHARE) : null);

  const branch = runs.filter((r) => r.bot.startsWith("branch-"));
  const seen = new Set(branch.flatMap((r) => (r.lowestGroup ? [r.lowestGroup] : [])));
  const need = Math.max(1, x.groups.length - 1);
  row("Trouble is shared", "map groups holding the lowest council in 2050, across branch bots", `${seen.size} of ${x.groups.length}`, `>= ${need}`,
    branch.length ? seen.size >= need : null);
  return rows;
}
