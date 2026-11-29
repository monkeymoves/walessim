/**
 * Click targets that hold still (check to 2034, blocker 4): the All Wales list kept its sort while
 * time ran, and the map re-zoomed on each council click, so the next click landed elsewhere.
 * Pure: RegionPanel.tsx and MapStage.tsx read these; tested in steadyTargets.test.ts.
 */
import type { BoardModel } from "../engine/api";
import { groupOf } from "./groups";

/**
 * The league's order: furthest behind first. While time runs it keeps the last order for the same
 * councils, so rows do not slide under the pointer (check to 2034, blocker 4: a click on Flintshire
 * opened Powys).
 */
export function leagueOrder(councils: readonly string[], meanOf: (code: string) => number, running: boolean, last?: string[]): string[] {
  if (running && last && last.length === councils.length && councils.every((c) => last.includes(c))) return last;
  return [...councils].sort((a, b) => meanOf(a) - meanOf(b));
}

/**
 * The councils the map frames. Nothing selected: the group shown, or the board. On a board in
 * groups, a council frames the group shown when it sits in it, else its own group, so a click
 * inside the group in view never moves the map (check to 2034, blocker 4: each click re-zoomed and
 * the next one missed). On a board without groups, a council frames itself and those one link away.
 */
export function frameFor(model: BoardModel, code: string | null, shown: readonly string[] | null): string[] {
  if (!code) return [...(shown ?? model.game.councils)];
  if (shown?.includes(code)) return [...shown];
  const own = groupOf(model, code);
  if (own) return own.councils;
  const near = model.links.filter((l) => l.from === code || l.to === code).map((l) => (l.from === code ? l.to : l.from));
  return [...new Set([code, ...near])].filter((c) => model.game.councils.includes(c));
}
