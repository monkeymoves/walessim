/**
 * One line of the election card's "Lost since, and why" list (Election.tsx). A council passed over
 * (rule P3) where a build in it or next to it was under way at the count says so, and when the
 * build works, never "nothing built in or near it" (final check after the clear round, item 1b:
 * Denbighshire read as passed over with nothing built while its Station quarter was under way).
 */
import type { BoardModel, BoardState, CouncilCode, ProjectState } from "../engine/api";
import { passedOverByGroup, reachesForP3 } from "../engine/api";
import { t } from "./lang";
import type { LostCause } from "./clock/headway";
import { councilName, projectName, whenWords } from "./words";

/**
 * A project within rule P3's reach of `code` (in it or one link away; on All Wales, anywhere in its
 * part of Wales) that was started by `step` and works only after it, the soonest working first. A
 * start stops rule P3 there, but what it took stays until the build works. The reach is the
 * engine's own (passed-reach.ts).
 */
export function underWayNear(model: BoardModel, state: BoardState, code: CouncilCode, step: number): ProjectState | null {
  return state.projects.filter((p) => p.startedStep <= step && p.readyStep >= step && reachesForP3(model, p, code)).sort((a, b) => a.readyStep - b.readyStep)[0] ?? null;
}

/** The words for a council lost at the count held on `step`, with its cause. */
export function lostLine(model: BoardModel, state: BoardState, code: CouncilCode, cause: LostCause, step: number): string {
  const council = councilName(model, code);
  const building = cause === "passed" ? underWayNear(model, state, code, step) : null;
  const byGroup = passedOverByGroup(model);
  if (building) return t(byGroup ? "boardclock.lost.passedStartedGroup" : "boardclock.lost.passedStarted", { council, project: projectName(model, building.project), when: whenWords(model, building.readyStep + 1) });
  return t(cause === "passed" && byGroup ? "boardclock.lost.passedGroup" : `boardclock.lost.${cause}`, { council });
}
