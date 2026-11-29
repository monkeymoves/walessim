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
 * Also the strip's other "why it moved": a fall in backing (cold playtest 11, must fix 9), why
 * each council was lost at a count, and passed over (rule P3) coming before the next one.
 */
import type { Action, BoardModel, BoardState, Contribution, CouncilCode } from "../../engine/api";
import { act, headway as onTheWay, nothingSoFar, RULE_IDS, scores, stepOfYear, stepsOf, yearOfStep } from "../../engine/api";
import { bestBuild, type BestBuild } from "../backingHolds";
import { nextElectionYear } from "../electionTargets";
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

/** Why a council stopped backing you, as the backers note and the election card name it. */
export type LostCause = "passed" | "expect" | "moods" | "deal" | "law" | "slipping";

/** The cause a backing record counts towards, or null for one no line names. */
function causeOf(c: Contribution): LostCause | null {
  if (c.rule === RULE_IDS.passedOver) return "passed";
  if (c.cause.kind === "law") return "law";
  if (c.cause.kind === "deal") return "deal";
  if (c.rule === RULE_IDS.momentum) return "slipping";
  if (c.rule === RULE_IDS.moods) return c.cause.kind === "people" && c.cause.expect ? "expect" : "moods";
  return null;
}

/**
 * Why a council's backing went under the line between `fromStep` and `toStep` (not included), from
 * the engine's ledger. Passed over (rule P3) when the council would still back you without it,
 * since that is what tipped it; else whichever cause took the most. Null when none took any.
 */
export function lostCause(model: BoardModel, state: BoardState, code: CouncilCode, fromStep: number, toStep: number, backing: number): LostCause | null {
  const sums = new Map<LostCause, number>();
  for (const c of state.ledger) {
    if (c.council !== code || c.quantity !== "backing" || c.step < fromStep || c.step >= toStep) continue;
    const k = causeOf(c);
    if (k) sums.set(k, (sums.get(k) ?? 0) + c.delta);
  }
  const passed = sums.get("passed") ?? 0;
  if (passed < 0 && backing - passed >= ruleParamOf(model, "P4", "backs_at", 5)) return "passed";
  const worst = [...sums.entries()].sort((a, b) => a[1] - b[1])[0];
  return worst && worst[1] < 0 ? worst[0] : null;
}

/** The councils backing you at 2026's count, before any election. */
const startBackers = (model: BoardModel, state: BoardState): CouncilCode[] => {
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  return model.game.councils.filter((c) => (state.history[0]?.councils[c]?.backing ?? 0) >= at);
};

/**
 * Why backing has fallen, for the backers chip (cold playtest 11, must fix 9: six of eight saw
 * backing slide from the first year with no warning that landed). Against the start before the
 * first election, and against the last election after it (recheck, blocker 1: the 2034 to 2042
 * falls had no note). `passed` when rule P3 tipped a council that has gone (check to 2034,
 * blocker 1: the note said "people expect more" when passed over did it). `since` is that
 * election's year, or null. `gone`: the councils then backing you that no longer do, for the note
 * under the chip (recheck after the hour round, blocker 1). Null when no fewer councils back you.
 */
export function backingFall(model: BoardModel, state: BoardState, backers: number): { fewer: number; passed: boolean; since: number | null; gone: CouncilCode[] } | null {
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  const last = state.election.records.at(-1);
  if (!last && !state.history[0]) return null;
  const was = last ? last.backers : startBackers(model, state);
  if (backers >= was.length) return null;
  const gone = was.filter((c) => (state.councils[c]?.backing ?? 0) < at);
  const passed = gone.some((c) => lostCause(model, state, c, last?.step ?? 0, Infinity, state.councils[c]!.backing) === "passed");
  return { fewer: was.length - backers, passed, since: last?.year ?? null, gone };
}

/**
 * The councils lost at the count of `year` since the count before it (or 2026), each with why,
 * for the election card (check to 2034, blocker 1). Backing is read at the count from the yearly
 * frame. `from` is the year compared with.
 */
export function lostAt(model: BoardModel, state: BoardState, year: number): { from: number; councils: { code: CouncilCode; cause: LostCause | null }[] } | null {
  const records = state.election.records;
  const i = records.findIndex((r) => r.year === year);
  if (i < 0) return null;
  const rec = records[i]!, prev = records[i - 1];
  const was = prev ? prev.backers : startBackers(model, state);
  const frame = state.history.find((f) => f.year === year);
  const councils = was.filter((c) => !rec.backers.includes(c)).map((code) => ({
    code,
    cause: lostCause(model, state, code, prev?.step ?? 0, rec.step, frame?.councils[code]?.backing ?? state.councils[code]?.backing ?? 0),
  }));
  return { from: prev?.year ?? model.game.first_year, councils };
}

/** How far ahead of an election the backers note warns of passed over (rule P3). */
const PASSED_WARN_YEARS = 1;

/**
 * Rule P3 ahead, for the backers note (check to 2034, blocker 1: it tipped councils in the election
 * year with no warning). Within a year of the next election, the councils that back you now that
 * its wear alone takes under the line by the count, if nothing is built in or near them, and the
 * cheapest of their best builds (`bestBuild`), which stops it there. Runs the rule as
 * people-moods.ts `passedOver` does, from the engine's own `lastReachedStep` and ledger.
 */
export function passedOverAhead(model: BoardModel, state: BoardState): { year: number; councils: CouncilCode[]; build: (BestBuild & { code: CouncilCode }) | null } | null {
  const year = nextElectionYear(model, state);
  if (year === null || year - state.year > PASSED_WARN_YEARS) return null;
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  const steps = Math.max(1, stepsOf(model, ruleParamOf(model, "P3", "years", 8)));
  const perYear = ruleParamOf(model, "P3", "loss_per_year", 0.1);
  const cap = ruleParamOf(model, "P3", "max_loss", Infinity);
  const until = stepOfYear(model, year);
  const councils = model.game.councils.filter((code) => {
    const c = state.councils[code];
    if (!c || c.backing < at) return false;
    const reached = c.lastReachedStep;
    let lost = -state.ledger.reduce((a, x) => (x.rule === RULE_IDS.passedOver && x.council === code && x.quantity === "backing" ? a + x.delta : a), 0);
    let take = 0;
    // the year closes run between now and the count, each as the engine runs it
    for (let s = state.step; s < until; s++) {
      const years = yearOfStep(model, s + 1) - yearOfStep(model, s);
      if (years <= 0) continue;
      const passed = cap === Infinity ? s - (reached ?? -1) >= steps : reached === null && s + 1 >= steps && lost < cap - 1e-9;
      if (!passed) continue;
      const loss = Math.min(Math.max(0, cap - lost), perYear * years);
      lost += loss;
      take += loss;
    }
    return take > 0 && c.backing - take < at;
  });
  if (!councils.length) return null;
  let build: (BestBuild & { code: CouncilCode }) | null = null;
  for (const code of councils) {
    const b = bestBuild(model, state, code);
    if (b && (!build || b.cost < build.cost)) build = { ...b, code };
  }
  return { year, councils, build };
}
