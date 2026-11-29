/**
 * Place visits on the board (docs/design/v2-board.md section 9): which places a build or a landed
 * event offers (`offerVisits`, the one door both paths use), a thin adapter to v1's pure
 * `gradeRhondda` for T1 places and `gradeBethesda` for T2, and the grade of a T3 place's one hard
 * choice, with the reason for it (`visitReading`). A grade scales the project the visit is about
 * (`gradeFactor`) and moves Backing there (rule V1). Place counts are never added into Wales
 * figures (ADR 0004).
 *
 * How often a place comes up (Luke's notes, item 4: "we should visit 4 different areas"): each
 * place is visited at most once a game, and a game holds at most `game.visits_max` visits, each to
 * a different place. None is offered before `game.visits_from_year` (2028): a build or event
 * before then offers nothing, and later ones offer the same places. Visits made and visits on
 * offer both count, so a game never offers more than it has room for. An offer stays open until the player goes (`game.visit_open_years` runs to the
 * end of the game), so a place is offered once a game at most. Why not let offers lapse: a lapsed
 * offer either comes back, which is the same place twice (what Luke flagged), or is lost for good,
 * often unseen on a board whose visit stop goes to the ticker (All Wales). Kept open, it waits on
 * its council's card. The rule reads only what the state already holds (the visits in the log and
 * the offers pending), so saves and run codes need no new state. Were `visit_open_years` ever cut
 * again, a lapsed place could be offered again: never twice at once, never after its visit.
 */
import { gradeBethesda, gradeRhondda } from "../../engine/places";
import { allHold, siteCouncils, trackValue } from "./conditions";
import type { StepCtx } from "./ctx";
import { applyOnce } from "./effects";
import { ruleParam } from "./rule-defaults";
import { stepOfYear, yearOfStep } from "./time";
import { GRADES } from "./types";
import type { Action, BoardModel, BoardState, Condition, CouncilCode, EventId, Grade, Pending, PlaceDef, PlaceId, PlaceOption, PlaceReading, ProjectId } from "./types";

/** Rule id of the place visit card (grade factors and backing), in model/board/rules/people.yaml. */
const VISIT_RULE = "V1";

type VisitAction = Extract<Action, { kind: "visit" }>;
type VisitPending = Extract<Pending, { kind: "visit" }>;

/** How much a grade scales the project the place is about (rule V1). */
export function gradeFactor(model: BoardModel, grade: Grade): number {
  return ruleParam(model, VISIT_RULE, `factor_${grade}`);
}

/** Backing points a grade moves in the visited council (rule V1). */
export function gradeBacking(model: BoardModel, grade: Grade): number {
  return ruleParam(model, VISIT_RULE, `backing_${grade}`);
}

/** Is this a wet time for the Rhondda's tips? The future's weather track now at or above V1 `wet_track`. */
export function wetNow(model: BoardModel, state: BoardState): boolean {
  return trackValue(model, state, "weather") >= ruleParam(model, VISIT_RULE, "wet_track");
}

/** The places visited so far this game, in the order visited, from the log (a visit is an action). */
export function placesVisited(state: BoardState): PlaceId[] {
  return state.log.flatMap((e) => (e.action.kind === "visit" ? [e.action.place] : []));
}

/** Visits this game can still offer: `game.visits_max` less the visits made and the visits on offer now. */
export function visitsLeft(model: BoardModel, state: BoardState): number {
  const open = state.pending.filter((p) => p.kind === "visit").length;
  return Math.max(0, model.game.visits_max - placesVisited(state).length - open);
}

/** May this place be offered now? From `game.visits_from_year` on, never visited this game, not on offer now, and a visit left. */
export function mayOfferVisit(model: BoardModel, state: BoardState, place: PlaceId): boolean {
  if (yearOfStep(model, state.step) < model.game.visits_from_year) return false;
  if (placesVisited(state).includes(place)) return false;
  if (state.pending.some((p) => p.kind === "visit" && p.place === place)) return false;
  return visitsLeft(model, state) > 0;
}

/** What offers a visit: a build of a project, or an event landing. */
export type VisitOfferer = { project: ProjectId } | { event: EventId };

/** Does this build or event offer this place? The place's own `offered_by` lists: the one home for it. */
function offers(place: PlaceDef, by: VisitOfferer): boolean {
  return "project" in by ? !!place.offered_by.projects?.includes(by.project) : !!place.offered_by.events?.includes(by.event);
}

/**
 * Offer the visits a build or a landed event brings, in the councils it stands in or landed on:
 * each place it offers there that `mayOfferVisit` allows, in model order, open from `since`.
 * The one door for both paths (actions.ts for a build, events.ts for an event).
 */
export function offerVisits(model: BoardModel, state: BoardState, by: VisitOfferer, councils: readonly CouncilCode[], since: number): void {
  for (const place of model.places) {
    if (!councils.includes(place.council) || !offers(place, by) || !mayOfferVisit(model, state, place.id)) continue;
    state.pending.push({ kind: "visit", place: place.id, council: place.council, offeredBy: { ...by }, since });
  }
}

/**
 * The step visits open (game.yaml `visits_from_year`): every build already standing offers its
 * places then, in the order built, as if built that day. A build is the usual way a place is
 * offered, and no place is offered before that year, so without this a first-year build never
 * offered its place at all (regions round, 29 Nov 2026). The visits a game cap still holds.
 */
export function offerStandingBuilds(model: BoardModel, state: BoardState, step: number): void {
  if (step !== stepOfYear(model, model.game.visits_from_year)) return;
  for (const p of state.projects) offerVisits(model, state, { project: p.project }, siteCouncils(model, { site: p.site }), step);
}

/** The T3 option a visit picked, if any. */
function pickedOption(place: PlaceDef, picks: string[]): PlaceOption | undefined {
  return place.options?.find((o) => o.id === picks[0]);
}

/** The v1 ids of a T2 place's readings (`reads`) that hold in its council now. */
const readNow = (model: BoardModel, state: BoardState, place: PlaceDef, list: PlaceReading[] | undefined): string[] =>
  (list ?? []).filter((x) => allHold(model, state, place.council, x.when)).map((x) => x.id);

/**
 * Why a visit got its grade, for the result card: a T3 grade rule that held (`better` when it
 * lifted the option above its default), the option's default (with the better rules that did not
 * hold), the tests a T1 or T2 board passed, or no pick or no board.
 */
export type VisitBecause =
  | { kind: "rule"; when: Condition[]; better: boolean }
  | { kind: "default"; missed: { grade: Grade; when: Condition[] }[] }
  | { kind: "tests"; passed: number; total: number }
  | { kind: "no_pick" }
  | { kind: "no_board" };

export interface VisitReading {
  grade: Grade;
  because: VisitBecause;
}

/**
 * The grade of a visit and why, without changing anything. T1 grades the picked tips with v1's
 * `gradeRhondda` (adequately while the board is not yet copied into the model). T2 grades the
 * picked threads with v1's `gradeBethesda`, its curveballs and cards read from the board through
 * the place's `reads`, over V1 `runs` seeded runs. T3 takes the first of the option's grades
 * whose conditions hold for the visited council.
 */
export function visitReading(model: BoardModel, state: BoardState, place: PlaceDef, picks: string[]): VisitReading {
  if (place.template === "T3") {
    const o = pickedOption(place, picks);
    if (!o) return { grade: "poorly", because: { kind: "no_pick" } };
    const held = o.grades.find((g) => allHold(model, state, place.council, g.when));
    const rank = (g: Grade) => GRADES.indexOf(g);
    if (held) return { grade: held.grade, because: { kind: "rule", when: held.when, better: rank(held.grade) > rank(o.default_grade) } };
    return { grade: o.default_grade, because: { kind: "default", missed: o.grades.filter((g) => rank(g.grade) > rank(o.default_grade)) } };
  }
  if (!place.board) return { grade: "adequately", because: { kind: "no_board" } };
  const result = place.template === "T2"
    ? gradeBethesda(place.board, picks, {
      active: readNow(model, state, place, place.reads?.curveballs), inPlay: readNow(model, state, place, place.reads?.cards),
      everPlayed: readNow(model, state, place, place.reads?.cards), seed: state.seed, runs: ruleParam(model, VISIT_RULE, "runs"),
    })
    : gradeRhondda(place.board, picks, wetNow(model, state));
  return { grade: result.grade, because: { kind: "tests", passed: result.tests.filter((t) => t.pass).length, total: result.tests.length } };
}

/** The grade of a visit, without changing anything (`visitReading` without the reason). */
export function visitGrade(model: BoardModel, state: BoardState, place: PlaceDef, picks: string[]): Grade {
  return visitReading(model, state, place, picks).grade;
}

/**
 * Hook for `act` on a visit: grade it, apply the T3 option's effects in the visited council, and
 * move Backing there by the grade. clock.ts sets the project's grade and removes the pending.
 */
export function gradeVisit(ctx: StepCtx, action: VisitAction, pending: VisitPending): Grade {
  const { model, state } = ctx;
  const place = model.places.find((p) => p.id === action.place);
  if (!place) return "poorly";
  const grade = visitGrade(model, state, place, action.picks);
  const cause = { kind: "visit", place: place.id, grade } as const;
  const option = place.template === "T3" ? pickedOption(place, action.picks) : undefined;
  if (option) applyOnce(ctx, option.effects, { councils: [pending.council] }, cause, { rule: VISIT_RULE });
  const points = gradeBacking(model, grade);
  if (points !== 0) ctx.change({ council: pending.council, quantity: "backing", delta: points, rule: VISIT_RULE, cause });
  return grade;
}
