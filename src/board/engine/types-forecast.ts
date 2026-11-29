/**
 * The forecast's views (api.ts `forecast` and `warningCover`): warned events, where they would be
 * called off, events called off lately, and what a build would do for a live warning
 * (luke-notes.md item 3). Split from types-views.ts, which re-exports them.
 */
import type { CouncilCode, EventId, ProjectId, Text } from "./types-model";
import type { Say } from "./types-state";

export interface ForecastWarning {
  event: EventId;
  name: Text;
  say: Say;
  /** The warned window, inclusive. */
  fromStep: number;
  toStep: number;
  /** Target first, then the others most at risk. */
  councils: CouncilCode[];
  good: boolean;
  /** Its `prepared_by`: one of these working in a council when it is due calls it off there (events-protect.ts). */
  preparedBy: ProjectId[];
  /** Warned councils it would be called off in if it were due now, each with the projects that stop it there. */
  stoppedIn: StoppedIn[];
}

/** A council an event is (or was) called off in, and the projects (ids, not state ids) that stop it there. */
export interface StoppedIn {
  council: CouncilCode;
  /** Empty when what a grown event grew from has eased there. */
  by: ProjectId[];
}

/** One event called off in the last year, for the slip that tells the player (events-protect.ts). */
export interface CalledOffView {
  event: EventId;
  name: Text;
  /** The step it was due in. */
  step: number;
  /** Where it was called off, each with what stopped it. */
  stopped: StoppedIn[];
  /** Where it still landed, if anywhere. */
  landed: CouncilCode[];
}

/**
 * What a build would do for one live warning (events-cover.ts): whether it is working before the
 * event is due, and the warned councils it would call it off in. `timing` compares the build's
 * ready step with the warned window: "in_time" when it works from a season before the window
 * opens, "too_late" when it is still being built when the window closes, "maybe" between.
 */
export interface WarningCover {
  event: EventId;
  fromStep: number;
  toStep: number;
  /** The build's ready step (it works from the next one, as the build card says). */
  readyStep: number;
  timing: "in_time" | "maybe" | "too_late";
  /** Warned councils this build would call it off in, that nothing stops now. */
  covers: CouncilCode[];
  /** Warned councils it would still land in, built or not. */
  left: CouncilCode[];
  /** Warned councils already stopped by what stands. */
  already: CouncilCode[];
  /** Every warned council, target first. */
  councils: CouncilCode[];
}

export interface Forecast {
  step: number;
  year: number;
  /** Every event warned and not yet landed, soonest first. */
  warnings: ForecastWarning[];
  /** Events called off in the last year, newest first. */
  calledOff: CalledOffView[];
  /** A hint at the future, sharper as the game goes, or null at the start. */
  future: Say | null;
}
