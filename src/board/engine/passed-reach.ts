/**
 * Rule P3's reach, in one home (people-moods.ts runs the rule, actions.ts marks a start, the UI
 * names what stops it). A council is reached by a project started in it or one link away. On a
 * board whose P3 card sets `by_group` to 1 (All Wales, Luke's note 12: "running around like an
 * idiot trying to balance all councils"), a start anywhere in its map group reaches it too, so the
 * player keeps five parts of Wales in mind, not 22 councils.
 */
import { neighbours, siteCouncils } from "./conditions";
import { optParam } from "./rules";
import type { BoardModel, CouncilCode, ProjectState } from "./types";
import { RULE_IDS } from "./types";

/** Does P3 count a start anywhere in a council's map group? Only on a board with map groups. */
export function passedOverByGroup(model: BoardModel): boolean {
  return model.game.map_groups.length > 0 && (optParam(model, RULE_IDS.passedOver, "by_group") ?? 0) >= 1;
}

/** The councils whose starts reach `code` for rule P3: itself, its neighbours, and its map group when P3 is by group. */
export function passedOverReach(model: BoardModel, code: CouncilCode): ReadonlySet<CouncilCode> {
  const reach = new Set<CouncilCode>([code, ...neighbours(model, code)]);
  if (passedOverByGroup(model)) {
    for (const g of model.game.map_groups) {
      const councils = model.game.areas[g.id] ?? [];
      if (councils.includes(code)) councils.forEach((c) => reach.add(c));
    }
  }
  return reach;
}

/** Does this project's site reach `code` for rule P3? */
export function reachesForP3(model: BoardModel, p: Pick<ProjectState, "site">, code: CouncilCode): boolean {
  const reach = passedOverReach(model, code);
  return siteCouncils(model, p).some((c) => reach.has(c));
}
