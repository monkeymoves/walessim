/**
 * What a build would do for the live warnings (luke-notes.md item 3: "say plainly before they pay
 * whether it will be ready in time and which council it covers"). For each warning that names the
 * project in its `prepared_by`, or that the build would call off somewhere, the build card learns:
 * - the warned councils the build would call it off in (judged by the same rule as the landing,
 *   `calledOffAt`, on the board now with the build standing and working);
 * - whether it is working before the event is due, from its real ready step and the warned window.
 */
import { calledOffAt } from "./events-protect";
import { buildSteps, projectDef, projectStateId, readyStepOf } from "./projects";
import type { Action, BoardModel, BoardState, CouncilCode, ProjectState, WarningCover } from "./types";

/**
 * When a build with this ready step works, against a warned window. In a step, projects ready then
 * start working before any event lands (clock-step.ts), so a build is in time for an event that
 * lands in its ready step or later. "in_time": ready by the window's first step, so it holds
 * wherever the event lands; "too_late": still building after its last; "maybe": in between, it
 * holds only if the event lands in its ready step or later. The card says "built by the end of"
 * the ready step's season, the same moment as the "Working from" season after it.
 */
export function coverTiming(readyStep: number, fromStep: number, toStep: number): WarningCover["timing"] {
  if (readyStep <= fromStep) return "in_time";
  if (readyStep > toStep) return "too_late";
  return "maybe";
}

/** The live warnings a build bears on, soonest first. Empty for anything but a new build. */
export function warningCover(model: BoardModel, state: BoardState, action: Action): WarningCover[] {
  if (action.kind !== "build") return [];
  const def = projectDef(model, action.project);
  if (!def) return [];
  const readyStep = readyStepOf(state, buildSteps(model, state, def, action.site));
  const built: ProjectState = {
    id: projectStateId(def.id, action.site), project: def.id, site: action.site, level: 1, status: "working",
    startedStep: state.step, readyStep: state.step, roots: 1, joined: false,
  };
  const withIt: BoardState = { ...state, projects: [...state.projects, built] };
  const out: WarningCover[] = [];
  for (const f of [...state.forecast].sort((a, b) => a.fromStep - b.fromStep || a.event.localeCompare(b.event))) {
    const e = model.events.find((d) => d.id === f.event);
    if (!e || e.good) continue;
    const already: CouncilCode[] = [];
    const covers: CouncilCode[] = [];
    const left: CouncilCode[] = [];
    for (const c of f.councils) {
      if (calledOffAt(model, state, e, c)) already.push(c);
      else if (calledOffAt(model, withIt, e, c)?.by.includes(built.id)) covers.push(c);
      else left.push(c);
    }
    if (covers.length === 0 && !e.prepared_by.includes(def.id)) continue;
    out.push({ event: e.id, fromStep: f.fromStep, toStep: f.toStep, readyStep, timing: coverTiming(readyStep, f.fromStep, f.toStep), covers, left, already, councils: [...f.councils] });
  }
  return out;
}
