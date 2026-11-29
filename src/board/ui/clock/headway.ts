/**
 * How the headline (Left for 2050) has moved, for the top strip (playtest 8: all eight players
 * felt nothing they did could matter in 2026 to 2036, while the headline sat at 45 to 47 as
 * whole numbers). Everything here reads the engine's own `scores` through the public API:
 * - `since`: the change since 2026, to one decimal, so a year's movement shows;
 * - `building`: how much of the headline is still on the way (builds under way, lifts bedding in
 *   or ramping: Left for 2050 counts them from the day a build starts), and the year the last of it
 *   lands, from the engine's own `headway` view;
 * - `nothing`: doing nothing so far, the same game on autopilot (cold playtest 11, must fix 8:
 *   the years wear Wales down, so a careful player can sit level with 2026 while far ahead of
 *   doing nothing, and was told only the first);
 * - `ifBuilt`: the headline if the project pointed at were built now;
 * - `built`: whether a build has been started, after which the strip leads with the gap to doing
 *   nothing (fun round: builds move Left for 2050 by tenths, so the gap is the reward to show).
 *
 * Also the strip's other "why it moved": a fall in backing (cold playtest 11, must fix 9).
 */
import type { Action, BoardModel, BoardState } from "../../engine/api";
import { act, headway as onTheWay, nothingSoFar, scores } from "../../engine/api";
import { ruleParamOf } from "../rules";
import { formatNum } from "../lang";

export interface Headway {
  /** Left for 2050 now, out of 100. */
  now: number;
  /** The same score of the 2026 board. */
  start: number;
  /** now less start. */
  since: number;
  /** The part of `now` that is still on the way: builds not yet open and lifts not yet grown in. */
  building: number;
  /** The year the last of it lands, or null when nothing is on the way. */
  buildingBy: number | null;
  /** Left for 2050 of doing nothing so far, or null when not asked for (or not to be had). */
  nothing: number | null;
  /** A build has been started this game. */
  built: boolean;
}

/**
 * The strip's account of the headline. `withNothing` also plays the same game on autopilot (about
 * half a second the first time in a game, then kept), so the strip asks for it a moment after it
 * first draws.
 */
export function headway(model: BoardModel, state: BoardState, withNothing = false): Headway {
  const sc = scores(model, state);
  const way = onTheWay(model, state);
  let nothing: number | null = null;
  if (withNothing) {
    try { nothing = nothingSoFar(model, state); } catch (e) { console.warn(e); }
  }
  return {
    now: sc.left,
    start: sc.start,
    since: sc.left - sc.start,
    building: way.comingPoints,
    buildingBy: way.comingBy,
    nothing,
    built: state.log.some((e) => e.action.kind === "build"),
  };
}

/** The headline if `action` were taken now, or null when it cannot be. Nothing is changed. */
export function headlineIf(model: BoardModel, state: BoardState, action: Action): number | null {
  try { return scores(model, act(model, state, action)).left; } catch { return null; }
}

/** One decimal, as the strip shows it. */
export const tenths = (n: number): number => Math.round(n * 10) / 10;

/** A score as the strip and the end screen show it: one decimal, "47.8". */
export const tenthText = (n: number): string => formatNum(tenths(n), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** A change as shown, with its sign and a true minus: "+6.2", "\u22123.0", or "0.0". */
export function signedTenth(n: number): string {
  const v = tenths(n);
  return (v > 0 ? "+" : v < 0 ? "\u2212" : "") + tenthText(Math.abs(v));
}

/** Which way a change reads at one decimal: a change that rounds to 0.0 is "same". */
export function direction(change: number): "up" | "down" | "same" {
  const r = tenths(change);
  return r > 0 ? "up" : r < 0 ? "down" : "same";
}

/**
 * The result's lines, rule G1: a gap under `little` is about the same, `little` a little, `some`
 * plainly, `much` much worse and `muchBetter` much better. One reading for the strip and the end.
 */
export function bandLinesOf(model: BoardModel): { little: number; some: number; much: number; muchBetter: number } {
  const much = ruleParamOf(model, "G1", "band_much", 10);
  return {
    little: ruleParamOf(model, "G1", "band_little", 1.5),
    some: ruleParamOf(model, "G1", "band_some", much),
    much,
    muchBetter: ruleParamOf(model, "G1", "band_much_better", much),
  };
}

/** The gap to doing nothing as the strip shows it: the two figures to a tenth, one less the other. Null without doing nothing. */
export const vsNothing = (h: Headway): number | null => (h.nothing === null ? null : tenths(tenths(h.now) - tenths(h.nothing)));

/** From the first build on, once doing nothing has been played, the strip's big figure is the gap to it, whichever way it goes. */
export const leadsWithGap = (h: Headway): boolean => h.built && vsNothing(h) !== null;

/**
 * Why backing has fallen, for the backers chip (cold playtest 11, must fix 9: six of eight saw
 * backing slide from the first year with no warning that landed). Against the start before the
 * first election, and against the last election after it (recheck, blocker 1: the 2034 to 2042
 * falls had no note). Before an election the start's nudge fades as moods move (rule P2), and from
 * `passedFrom` a council with nothing built in or near it backs you less (rule P3); after one,
 * people expect more each term (rule P1). `since` is that election's year, or null. Null when
 * no fewer councils back you.
 */
export function backingFall(model: BoardModel, state: BoardState, backers: number): { fewer: number; passed: boolean; passedFrom: number; since: number | null } | null {
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  const last = state.election.records.at(-1);
  const first = state.history[0];
  if (!last && !first) return null;
  const was = last ? last.backers.length : model.game.councils.filter((c) => (first!.councils[c]?.backing ?? 0) >= at).length;
  if (backers >= was) return null;
  const passedFrom = model.game.first_year + ruleParamOf(model, "P3", "years", 8);
  return { fewer: was - backers, passed: state.year >= passedFrom, passedFrom, since: last?.year ?? null };
}
