/**
 * Skilled with a handicap or a brief (docs/design/v2-board.md 16.6, v3-wales.md section 4): Sleeper,
 * Rescue, Scatter and Spreader, and the All Wales bots that play one map group: the most
 * populous group first ("South East first does not win") and a rescue in each group ("Every group
 * has a lever"). Split from bots-strategies.ts; each is `skilled` with an `allow` rule.
 */
import { neighbours, siteCouncils } from "./conditions";
import { freshStartDiscount } from "./roots";
import { lowestCouncils, lowestCount } from "./score";
import { peopleShares } from "./people";
import type { BotView } from "./bots-common";
import { buildOptions, optionCouncils } from "./bots-common";
import { areaFirst, skilled, type Bot } from "./bots-strategies";
import { inArea } from "./areas";
import type { ActionOption, AreaId, BoardModel, BranchId, CouncilCode } from "./types";

/** Sleeper wakes in this year (16.6). */
export const SLEEPER_WAKES = 2034;
/** Rescue spends only in the three lowest councils until this year (16.6). */
export const RESCUE_UNTIL = 2038;

/** Sleeper (16.6): does nothing at all until 2034, then plays as Skilled. */
export function sleeper(): Bot {
  return { ...skilled({ id: "sleeper" }), awakeYear: SLEEPER_WAKES };
}

/** The three councils lowest in 2026 (by their mean of six measures), from the first frame. */
export function lowestIn2026(v: BotView): CouncilCode[] {
  const board = v.state.history[0]?.councils ?? v.state.councils;
  return lowestCouncils(v.model, board, lowestCount(v.model));
}

/** Rescue (16.6): spends only in the three councils lowest in 2026 until 2038, then plays as Skilled. */
export function rescue(): Bot {
  return skilled({
    id: "rescue", saveFrom: RESCUE_UNTIL,
    allow: (v, o) => v.state.year >= RESCUE_UNTIL || optionCouncils(v.model, o).some((c) => lowestIn2026(v).includes(c)),
  });
}

/** Councils where this bot already has a project of the branch, and their neighbours. */
function nearOwn(v: BotView, branch: BranchId): Set<CouncilCode> {
  const out = new Set<CouncilCode>();
  for (const p of v.state.projects) {
    if (v.model.projects.find((d) => d.id === p.project)?.branch !== branch) continue;
    for (const c of siteCouncils(v.model, p)) {
      out.add(c);
      for (const n of neighbours(v.model, c)) out.add(n);
    }
  }
  return out;
}

/** Scatter (16.6): as Skilled, but never builds within one link of its own projects of the same branch. Upgrades are allowed. */
export function scatter(): Bot {
  return skilled({
    id: "scatter",
    allow: (v, o) => o.action.kind !== "build" || !o.branch || !optionCouncils(v.model, o).some((c) => nearOwn(v, o.branch!).has(c)),
  });
}

/** The builds allowed now that would get a fresh start (rule R3), worked out once per state. */
const freshCache = new WeakMap<BotView["state"], Set<ActionOption>>();
function freshOptions(v: BotView): Set<ActionOption> {
  let got = freshCache.get(v.state);
  if (!got) {
    got = new Set(buildOptions(v).filter((o) => {
      const def = v.model.projects.find((d) => d.id === o.project);
      return o.action.kind === "build" && !!def && freshStartDiscount(v.model, v.state, def.cost, o.action.site) > 0;
    }));
    freshCache.set(v.state, got);
  }
  return got;
}

/**
 * Spreader (playtest 9 should-fix 10, the designer's complaint): as Skilled, but whenever a build
 * with a fresh start (rule R3) is on offer it takes one of those, so it chases new councils over
 * depth. Not one of the thirteen: the balance script plays it beside them, and depth should beat it.
 */
export function spreader(): Bot {
  return skilled({
    id: "spreader",
    allow: (v, o) => {
      const fresh = freshOptions(v);
      return fresh.size === 0 || fresh.has(o);
    },
  });
}

/** The map group with the most people (All Wales: the South East, 49 in 100), or undefined on a board without map groups. */
export function mostPeopleGroup(model: BoardModel): AreaId | undefined {
  const shares = peopleShares(model);
  const people = (g: AreaId) => inArea(model, g).reduce((a, c) => a + (shares[c] ?? 0), 0);
  return model.game.map_groups.map((g) => g.id).sort((a, b) => people(b) - people(a) || a.localeCompare(b))[0];
}

/** Group first (v3-wales.md section 4): builds only in the most populous map group. Null without map groups. */
export function groupFirst(model: BoardModel): Bot | null {
  const g = mostPeopleGroup(model);
  return g ? areaFirst(g, "group-first") : null;
}

/** The bot id of a group's rescue. */
export const groupRescueId = (group: AreaId): string => `rescue-${group}`;

/** A group's rescue (v3-wales.md section 4, "Every group has a lever"): spends only in one map group until 2038, then plays as Skilled. */
export function groupRescue(group: AreaId): Bot {
  return skilled({
    id: groupRescueId(group), saveFrom: RESCUE_UNTIL,
    allow: (v, o) => v.state.year >= RESCUE_UNTIL || optionCouncils(v.model, o).some((c) => inArea(v.model, group).includes(c)),
  });
}
