/**
 * The Wales you did not build (docs/design/v2-board.md 16.5.3 item 6): the nearest other ending,
 * how near each ending came, and its ghost map, the 2050 board the same game number would have
 * reached on that ending's keystone route. Split from endings.ts, which calls `nearestNotBuilt`
 * and `ghostFrame` for the end screen.
 */
import { autopilot, branchBot, playGame } from "./bots";
import { secondBranch } from "./bots-strategies";
import { allEndHold, endHolds } from "./end-conditions";
import { scores } from "./score";
import type { BoardModel, BoardState, EndingDef, Frame, ProjectDef, Scores } from "./types";
import { endKeystone } from "./types";

/** The branch's own projects working now (legacy projects aside), highest tier first. */
const branchTier = (model: BoardModel, state: BoardState, branch: string): number => Math.max(0, ...state.projects
  .filter((p) => p.status === "working")
  .map((p) => model.projects.find((d) => d.id === p.project))
  .filter((d): d is ProjectDef => !!d && d.branch === branch && !d.legacy_of)
  .map((d) => d.tier));

/**
 * How near one condition is, 0 to 1: 1 when it holds; for a keystone not standing, how far up its
 * branch you built (a working tier 2 is two thirds of the way to a tier 3 keystone, never 1).
 */
function conditionNear(model: BoardModel, state: BoardState, c: EndingDef["when"][number]): number {
  if (endHolds(model, state, c)) return 1;
  if (c.kind !== "keystone") return 0;
  const key = model.projects.find((d) => d.id === endKeystone(model, c));
  return key && key.tier > 0 ? Math.min(0.9, branchTier(model, state, key.branch) / key.tier) : 0;
}

/** The share of an ending's conditions that hold now (its nearness), 0 to 1, with a keystone's branch counted part way. */
function nearness(model: BoardModel, state: BoardState, e: EndingDef): number {
  if (e.when.length === 0) return 0;
  return e.when.reduce((a, c) => a + conditionNear(model, state, c), 0) / e.when.length;
}

/**
 * Could this ending be "the Wales you did not build"? Not when you did build it: every condition
 * holds and it lost only on priority, or its keystone stands (playtest 9: "With room for the rivers,
 * you might have had: The green valleys" after building Rivers given room).
 */
export function notBuildable(model: BoardModel, state: BoardState, e: EndingDef): boolean {
  if (e.when.length === 0) return false;
  if (allEndHold(model, state, e.when)) return true;
  return e.when.some((c) => c.kind === "keystone" && state.projects.some((p) => p.project === endKeystone(model, c) && p.status === "working"));
}

/**
 * The nearest other ending you did not build. A route of your own first, an ending with a keystone
 * (it has a ghost map, and it is a Wales worth trying for: playtest 9 found "you might have had:
 * Two countries" in game after game, since half its conditions hold whenever a keystone stands);
 * then the most of its conditions holding, a keystone's branch counted part way; then by priority.
 * Never the fallback, never one you built, and never one named by the result alone (the collapse
 * and the triumph): a band is where a game ends, not a route to take.
 */
export function nearestNotBuilt(model: BoardModel, state: BoardState, built: EndingDef): EndingDef {
  const others = model.endings.filter((e) => e.id !== built.id && e.when.length > 0 && !e.when.some((c) => c.kind === "result"));
  const open = others.filter((e) => !notBuildable(model, state, e));
  const route = (e: EndingDef) => Number(e.when.some((c) => c.kind === "keystone"));
  const byNear = (xs: EndingDef[]) => [...xs].sort((a, b) => route(b) - route(a) || nearness(model, state, b) - nearness(model, state, a) || a.priority - b.priority)[0];
  return byNear(open) ?? byNear(others) ?? built;
}

/** One game on autopilot: its end state, and Left for 2050 at each step it stopped to decide. */
interface AutopilotRun { end: BoardState; steps: number[]; left: number[] }

/** The last few autopilot games, by model and game: the top strip asks every season, the end screen once. */
const runs = new WeakMap<BoardModel, Map<string, AutopilotRun>>();
const RUNS_KEPT = 4;

/** The same game number and start played on autopilot, played once and kept. */
function autopilotRun(model: BoardModel, state: BoardState): AutopilotRun {
  let byGame = runs.get(model);
  if (!byGame) runs.set(model, (byGame = new Map()));
  const key = `${state.gameNumber}|${state.start}`;
  const hit = byGame.get(key);
  if (hit) return hit;
  const steps: number[] = [], left: number[] = [];
  const end = playGame(model, autopilot, state.gameNumber, state.start, undefined, (s) => {
    // a second look at the same step (a stop, then the year's end) is the later board
    if (steps[steps.length - 1] === s.step) left[left.length - 1] = scores(model, s).left;
    else { steps.push(s.step); left.push(scores(model, s).left); }
  });
  if (steps[steps.length - 1] !== end.step) { steps.push(end.step); left.push(scores(model, end).left); }
  const run = { end, steps, left };
  if (byGame.size >= RUNS_KEPT) byGame.delete(byGame.keys().next().value!);
  byGame.set(key, run);
  return run;
}

/** Scores of the same game number and start played on autopilot. */
export function autopilotScores(model: BoardModel, state: BoardState): Scores {
  return scores(model, autopilotRun(model, state).end);
}

/**
 * Doing nothing so far (cold playtest 11, must fix 8: winners were told they failed): Left for
 * 2050 of the same game number and start on autopilot, as it stood at the last step on or before
 * this one where autopilot stopped to decide (the last step of each year and its stops). Same
 * weather, same events, so the gap is what the player's choices made.
 */
export function nothingSoFar(model: BoardModel, state: BoardState): number {
  const run = autopilotRun(model, state);
  let i = 0;
  while (i + 1 < run.steps.length && run.steps[i + 1]! <= state.step) i++;
  return run.left[i]!;
}

/**
 * The ghost map of the Wales you did not build (16.5.3 item 6): the 2050 board of the same game
 * number and start, played by the branch bot of that ending's keystone. Null for an ending with no
 * keystone of its own, since no one bot plays that route. A game estimate of another route.
 */
export function ghostFrame(model: BoardModel, state: BoardState, other: EndingDef): Frame | null {
  const key = other.when.find((c) => c.kind === "keystone");
  const project = key?.kind === "keystone" ? model.projects.find((p) => p.id === endKeystone(model, key)) : undefined;
  if (!project) return null;
  const ghost = playGame(model, branchBot(project.branch, secondBranch(model, project.branch)), state.gameNumber, state.start);
  return ghost.history[ghost.history.length - 1] ?? null;
}
