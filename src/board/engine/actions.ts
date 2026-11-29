/**
 * What each action does to the draft once `blockers` has allowed it: build, upgrade, pass or
 * repeal a law, and settle a place visit's grade on the project it scales. Responses are
 * events.ts (package 3), called through hooks.ts.
 */
import { answersOf } from "./asked";
import { siteCouncils } from "./conditions";
import type { StepCtx } from "./ctx";
import { buildDiscounts, buildSteps, costOf, projectDef, projectStateId, readyStepOf, siteOf } from "./projects";
import { reachesForP3 } from "./passed-reach";
import { offerVisits, type VisitOfferer } from "./places";
import { settleStanding } from "./standing";
import type { Action, BoardModel, BoardState, Grade, PlaceDef, ProjectState } from "./types";
import { RULE_IDS } from "./types";

type Build = Extract<Action, { kind: "build" }>;
type Upgrade = Extract<Action, { kind: "upgrade" }>;
type Law = Extract<Action, { kind: "law" }>;
type Visit = Extract<Action, { kind: "visit" }>;

function pay(ctx: StepCtx, cost: number, project: string, site: ProjectState["site"]): void {
  if (cost <= 0) return;
  ctx.change({ council: null, quantity: "coins", delta: -cost, rule: `project:${project}`, cause: { kind: "project", project, site } });
}

/** Start a project: pay, place it as being built (or working at once), mark the places it reaches, offer any place it names. */
export function applyBuild(ctx: StepCtx, a: Build): void {
  const { model, state } = ctx;
  const def = projectDef(model, a.project)!;
  const cost = costOf(model, state, a);
  const free = state.freeProject === a.project;
  const { fresh, deal } = buildDiscounts(model, state, def, a.site);
  // Each discount is written as its own coins record, so its Why? ends at its rule (R3 or P6),
  // and roots.ts can find a fresh start later.
  const cause = { kind: "project", project: a.project, site: a.site } as const;
  if (fresh > 0) ctx.change({ council: null, quantity: "coins", delta: fresh, rule: RULE_IDS.freshStart, cause });
  if (deal > 0) ctx.change({ council: null, quantity: "coins", delta: deal, rule: RULE_IDS.hungTerm, cause });
  pay(ctx, cost + fresh + deal, a.project, a.site);
  if (free) state.freeProject = null;
  const bs = buildSteps(model, state, def, a.site);
  // Rule P7: judged now, against what each council is asking for as the player sees it.
  const answers = answersOf(model, state, def, a.site);
  state.projects.push({
    id: projectStateId(a.project, a.site), project: a.project, site: { ...a.site } as ProjectState["site"], level: 1,
    status: bs === 0 ? "working" : "building", startedStep: state.step, readyStep: readyStepOf(state, bs), roots: 1, joined: false,
    ...(free ? { free: true } : {}),
    ...(answers.length ? { answers } : {}),
  });
  // rule P3: every council this start reaches (passed-reach.ts) was reached now
  for (const code of model.game.councils) {
    const c = state.councils[code];
    if (c && reachesForP3(model, { site: a.site as ProjectState["site"] }, code)) c.lastReachedStep = state.step;
  }
  offerVisits(model, state, { project: def.id }, siteOf(model, a.site), state.step);
}

export function applyUpgrade(ctx: StepCtx, a: Upgrade): void {
  const p = ctx.state.projects.find((x) => x.id === projectStateId(a.project, a.site))!;
  pay(ctx, costOf(ctx.model, ctx.state, a), a.project, a.site);
  p.level = Math.min(3, p.level + 1) as ProjectState["level"];
}

/**
 * Pass or repeal a law: one law change used. Its backing cost (never coins) falls at once in the
 * councils its card names and stands as long as the law does; a repeal gives it back (standing.ts).
 */
export function applyLaw(ctx: StepCtx, a: Law): void {
  const { state } = ctx;
  state.laws = a.pass ? [...state.laws, a.law] : state.laws.filter((l) => l !== a.law);
  state.lawChangesLeft = Math.max(0, state.lawChangesLeft - 1);
  settleStanding(ctx, state.step);
}

/**
 * The project a place visit scales: the project whose build offered it, standing in or touching
 * the place's council ("You are building X here: choose how it is done"), else the place's
 * `scales` project standing there. None when neither stands there yet.
 */
export function scaledProject(model: BoardModel, state: BoardState, place: PlaceDef, offeredBy?: VisitOfferer): ProjectState | undefined {
  const at = (id: string | undefined) => id ? state.projects.find((p) => p.project === id && siteCouncils(model, p).includes(place.council)) : undefined;
  return at(offeredBy && "project" in offeredBy ? offeredBy.project : undefined) ?? at(place.scales);
}

/** After a visit is graded: the grade scales its project, the visit is used and the offer closes. */
export function settleVisit(ctx: StepCtx, a: Visit, grade: Grade): void {
  const { model, state } = ctx;
  const place = model.places.find((p) => p.id === a.place);
  const offer = state.pending.find((x) => x.kind === "visit" && x.place === a.place);
  const p = place ? scaledProject(model, state, place, offer?.kind === "visit" ? offer.offeredBy : undefined) : undefined;
  if (p) p.grade = grade;
  state.pending = state.pending.filter((x) => !(x.kind === "visit" && x.place === a.place));
}
