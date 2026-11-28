/**
 * Finished bot runs, summarised for the balance table of docs/design/v2-board.md sections 13.2 and
 * 16.6, and the plain statistics the table uses. bots-marks.ts turns runs into the table;
 * scripts/board-balance.ts plays the games; bots.test.ts checks the measures on made-up runs.
 * Everything here is plain data, so runs can cross a process boundary as JSON.
 */
import { inArea } from "./areas";
import { mapGroupOf } from "./map-groups";
import { keystonesStanding } from "./end-conditions";
import { pickEnding } from "./endings";
import { frameAtYear } from "./frame";
import { councilMean, lowestCouncils, scores } from "./score";
import type { AreaId, BoardModel, BoardState, CouncilCode, Frame, MeasureId, StepReport } from "./types";
import { stepOfYear } from "./time";
import { MEASURE_IDS } from "./types";

/** One finished game by one bot. */
export interface RunResult {
  bot: string;
  game: number;
  start: string;
  future: string;
  ending: string;
  /** The result out of 100: Left for 2050 (16.3.6). */
  result: number;
  /** Life in your years, out of 100. */
  life: number;
  /** The 2026 board's score, out of 100. */
  startScore: number;
  /** Working keystones in 2050, and their branches. */
  keystones: string[];
  keystoneBranches: string[];
  /** Projects standing (working or building) in 2050. */
  projects: number;
  /** End board: per council (game order) six measures, young adult share and Backing, each 0 to 1. */
  vector: number[];
  /** The same in May 2034 (paths part over time). */
  vector2034: number[];
  /** Council measures, 0 to 10, per council in game order, MEASURE_IDS order. */
  measures: number[][];
  /** Mean young adult share (in 100) of the edge councils (area `edge`: the valleys on the South East) in 2050. */
  edgeYoung: number;
  /** Lowest and highest young adult share of any council in any yearly frame, as a share of its 2026 value. */
  youngRatio: { min: number; max: number };
  /** Momentum changes over the game (yearly frames, all councils). */
  tips: number;
  /** Councils that were ever on the rise. */
  risen: CouncilCode[];
  electionsLost: number;
  /** Councils backing you at each election, by its year (no wipe-out, playtest 10 must-fix 4). */
  backersAt?: { year: number; backers: number }[];
  /** Elections held in the game (five in a whole game). */
  elections: number;
  /** Coins paid in over the game, and coins lost to a full purse (B1 `purse_max`), when the run watched its steps. */
  coins?: { income: number; lost: number };
  /** After the first lost election, was the next one won? null with no loss or no election after it. */
  recovered: boolean | null;
  /** The council lowest in 2026: how far its mean moved by 2050, and whether it was ever on the rise. */
  lowestChange: number;
  lowestRose: boolean;
  /** The six chapter ids, in order. */
  chapters: string[];
  /** Elections won strongly (won well). */
  strongWins: number;
  /** The map group of the lowest council in 2050 ("Trouble is shared"); absent on a board without map groups. */
  lowestGroup?: AreaId;
  /** Each map group's lowest council in 2026: how far its mean moved by 2050 ("Every group has a lever"). */
  groupLows?: Record<AreaId, number>;
  /** Times the clock paused for the player by default (`pausesOf`), when the run watched its steps. */
  pauses?: number;
  /** The result at the first election less the 2026 board's score (things move early). */
  early?: number;
}

function vectorOf(model: BoardModel, councils: Record<CouncilCode, { measures: Record<MeasureId, number>; young: number; backing: number }>): number[] {
  return model.game.councils.flatMap((c) => {
    const x = councils[c];
    return x ? [...MEASURE_IDS.map((m) => x.measures[m] / 10), x.young / 100, x.backing / 10] : [];
  });
}

/** Sums the coins of a game's own steps: pass `observe` to `playGame` as `onReports`, then read `coins()`. */
export function coinWatch(): { observe: (reports: StepReport[]) => void; coins: () => { income: number; lost: number } } {
  let income = 0;
  let lost = 0;
  return {
    observe: (reports) => {
      for (const r of reports) {
        income += r.coins.income;
        lost += r.coins.lost ?? 0;
      }
    },
    coins: () => ({ income, lost }),
  };
}

/**
 * Times a step pauses the clock for a player on the default settings: a hard stop, or a stop that
 * is on by default and not sent to the ticker by the board's stop budget. The mark "The player can
 * keep up" (v3-wales.md section 2) counts these in a Skilled game.
 */
export function pausesOf(model: BoardModel, reports: StepReport[]): number {
  return reports.filter((r) => r.stops.some((s) => s.hard || (!!model.game.stops[s.kind]?.on && !s.ticker))).length;
}

/** Counts the pauses of a game's own steps: pass `observe` to `playGame` as `onReports` (or call it from there), then read `pauses()`. */
export function pauseWatch(model: BoardModel): { observe: (reports: StepReport[]) => void; pauses: () => number } {
  let n = 0;
  return { observe: (reports) => { n += pausesOf(model, reports); }, pauses: () => n };
}

/**
 * Watches a game for the headline at the first election: pass `observe` to `playGame`, then read
 * `early()` (the result there less the 2026 board's score; undefined if the game never got there).
 */
export function earlyWatch(model: BoardModel): { observe: (s: BoardState) => void; early: () => number | undefined } {
  const at = stepOfYear(model, model.game.election_years[0] ?? model.game.end_year);
  let early: number | undefined;
  return {
    observe: (s) => {
      if (early !== undefined || s.step < at) return;
      const sc = scores(model, s);
      early = sc.result - sc.start;
    },
    early: () => early,
  };
}

/** Each map group's lowest council in 2026, and how far its mean moved by 2050. Empty without map groups. */
function groupLowsOf(model: BoardModel, state: BoardState): Record<AreaId, number> | undefined {
  const first = state.history[0];
  if (!first || model.game.map_groups.length === 0) return undefined;
  return Object.fromEntries(model.game.map_groups.map((g) => {
    const low = lowestCouncils({ ...model, game: { ...model.game, councils: inArea(model, g.id) } }, first.councils, 1)[0];
    return [g.id, low ? councilMean(state.councils[low]!) - councilMean(first.councils[low]!) : NaN];
  }));
}

/** Summarise a finished state for the table. */
export function runResult(model: BoardModel, bot: string, game: number, state: BoardState, early?: number, coins?: { income: number; lost: number }, pauses?: number): RunResult {
  const sc = scores(model, state);
  const first = state.history[0];
  const frames: Frame[] = [...state.history];
  const keystones = keystonesStanding(model, state);
  const ratios = frames.flatMap((f) => model.game.councils.map((c) => {
    const was = first?.councils[c]?.young ?? 0;
    return was > 0 ? (f.councils[c]?.young ?? was) / was : 1;
  }));
  let tips = 0;
  for (let i = 1; i < frames.length; i++) {
    for (const c of model.game.councils) if (frames[i]!.councils[c]?.momentum !== frames[i - 1]!.councils[c]?.momentum) tips++;
  }
  const risen = model.game.councils.filter((c) => frames.some((f) => f.councils[c]?.momentum === "rising"));
  const records = state.election.records;
  const lostAt = records.findIndex((r) => r.result === "lost");
  const lowest = first ? lowestCouncils(model, first.councils, 1)[0] : undefined;
  const edge = inArea(model, "edge").filter((c) => state.councils[c]);
  const lowestNow = model.game.map_groups.length > 0 ? lowestCouncils(model, state.councils, 1)[0] : undefined;
  const groupLows = groupLowsOf(model, state);
  return {
    bot, game, start: state.start, future: state.future, ending: pickEnding(model, state).id,
    result: sc.result, life: sc.life, startScore: sc.start,
    keystones, keystoneBranches: keystones.map((k) => model.projects.find((d) => d.id === k)?.branch ?? ""),
    projects: state.projects.length,
    vector: vectorOf(model, state.councils),
    vector2034: vectorOf(model, frameAtYear(state, 2034)?.councils ?? state.councils),
    measures: model.game.councils.map((c) => MEASURE_IDS.map((m) => state.councils[c]!.measures[m])),
    edgeYoung: edge.length ? edge.reduce((a, c) => a + state.councils[c]!.young, 0) / edge.length : NaN,
    youngRatio: { min: Math.min(...ratios), max: Math.max(...ratios) },
    tips, risen,
    electionsLost: records.filter((r) => r.result === "lost").length,
    backersAt: records.map((r) => ({ year: r.year, backers: r.backers.length })),
    elections: records.length,
    ...(coins ? { coins } : {}),
    recovered: lostAt >= 0 && records[lostAt + 1] ? records[lostAt + 1]!.result !== "lost" : null,
    lowestChange: lowest && first ? councilMean(state.councils[lowest]!) - councilMean(first.councils[lowest]!) : NaN,
    lowestRose: !!lowest && risen.includes(lowest),
    chapters: state.story.chapters.map((c) => c.chapter),
    ...(early !== undefined ? { early } : {}),
    strongWins: records.filter((r) => r.result === "strong_win").length,
    ...(lowestNow ? { lowestGroup: mapGroupOf(model, lowestNow) } : {}),
    ...(groupLows ? { groupLows } : {}),
    ...(pauses !== undefined ? { pauses } : {}),
  };
}

export const distance = (a: number[], b: number[]): number => a.reduce((s, v, i) => s + Math.abs(v - (b[i] ?? 0)), 0) / Math.max(1, a.length);
export const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/** The p-th percentile (0 to 100) by linear interpolation. */
export function percentile(xs: number[], p: number): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const i = (p / 100) * (s.length - 1);
  const lo = Math.floor(i);
  return s[lo]! + (s[Math.min(lo + 1, s.length - 1)]! - s[lo]!) * (i - lo);
}
export const median = (xs: number[]): number => percentile(xs, 50);

export const byBot = (runs: RunResult[], bot: string): RunResult[] => runs.filter((r) => r.bot === bot).sort((a, b) => a.game - b.game);

/** Pairs of runs of two bots on the same game number. */
export const sameGame = (a: RunResult[], b: RunResult[]): (readonly [RunResult, RunResult])[] => a.flatMap((x) => {
  const y = b.find((r) => r.game === x.game);
  return y ? [[x, y] as const] : [];
});

/** Each bot's median result, spread and ending counts, for the log. */
export function botSummary(runs: RunResult[]): { bot: string; median: number; p10: number; p90: number; endings: Record<string, number>; keystones: number }[] {
  return [...new Set(runs.map((r) => r.bot))].map((bot) => {
    const rs = byBot(runs, bot);
    const endings: Record<string, number> = {};
    for (const r of rs) endings[r.ending] = (endings[r.ending] ?? 0) + 1;
    return { bot, median: median(rs.map((r) => r.result)), p10: percentile(rs.map((r) => r.result), 10), p90: percentile(rs.map((r) => r.result), 90), endings, keystones: mean(rs.map((r) => r.keystones.length)) };
  });
}
