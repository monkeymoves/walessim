/**
 * One line of the election card's "Lost since, and why" list (Election.tsx). A council passed over
 * (rule P3) where a build in it or next to it was under way at the count says so, and when the
 * build works, never "nothing built in or near it" (final check after the clear round, item 1b:
 * Denbighshire read as passed over with nothing built while its Station quarter was under way).
 */
import type { BoardModel, BoardState, CouncilCode, ProjectState } from "../engine/api";
import { t } from "./lang";
import type { LostCause } from "./clock/headway";
import { councilName, projectName, whenWords } from "./words";

/**
 * A project in `code` or one link away that was started by `step` and works only after it, the
 * soonest working first. A start stops rule P3 there, but what it took stays until the build works.
 * "In or next to" is the engine's reach for rule P3 (people-moods.ts `lastReached`).
 */
export function underWayNear(model: BoardModel, state: BoardState, code: CouncilCode, step: number): ProjectState | null {
  const near = new Set([code]);
  for (const l of model.links) {
    if (l.from === code) near.add(l.to);
    if (l.to === code) near.add(l.from);
  }
  const touches = (p: ProjectState) => {
    if (p.site.council !== undefined) return near.has(p.site.council);
    const l = model.links.find((x) => x.id === p.site.link);
    return !!l && (near.has(l.from) || near.has(l.to));
  };
  return state.projects.filter((p) => p.startedStep <= step && p.readyStep >= step && touches(p)).sort((a, b) => a.readyStep - b.readyStep)[0] ?? null;
}

/** The words for a council lost at the count held on `step`, with its cause. */
export function lostLine(model: BoardModel, state: BoardState, code: CouncilCode, cause: LostCause, step: number): string {
  const council = councilName(model, code);
  const building = cause === "passed" ? underWayNear(model, state, code, step) : null;
  if (building) return t("boardclock.lost.passedStarted", { council, project: projectName(model, building.project), when: whenWords(model, building.readyStep + 1) });
  return t(`boardclock.lost.${cause}`, { council });
}
