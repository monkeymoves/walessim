/**
 * What you did best (cold playtest 11: "the end never says what you did best"): three lines under
 * the verdict, each read from the game's own record, as pure functions so they can be tested.
 * 1. The council you lifted most (all six measures together, or that held up best) and the build whose ledger records
 *    lifted it most there (the same records every Why? reads).
 * 2. The measure that rose most on average across the board's councils.
 * 3. One thing kept: trouble called off, a deal kept, or the promise kept. With none, the nearest
 *    miss: the lost election closest to a win, else the promise not kept.
 * No words are written here: the screen says these with model/i18n/{en,cy}/boardend.json.
 */
import { MEASURE_IDS } from "../../engine/api";
import type { BoardModel, BoardState, CouncilCode, Frame, MeasureId } from "../../engine/api";
import { calledOffOf, dealsOf, promiseOf, type CalledOffLine, type DealLine, type PromiseRecord } from "./record";
import { changes } from "./view";

export interface LiftedMost { council: CouncilCode; from: number; to: number; project: string | null }
export interface RoseMost { measure: MeasureId; from: number; to: number }
export type Kept =
  | { kind: "calledOff"; line: CalledOffLine }
  | { kind: "deal"; line: DealLine }
  | { kind: "promise"; promise: PromiseRecord }
  | { kind: "nearElection"; year: number; share: number }
  | { kind: "promiseMissed"; promise: PromiseRecord };
export interface Best { lifted: LiftedMost | null; rose: RoseMost | null; kept: Kept | null }

const MEASURES = new Set<string>(MEASURE_IDS);

/** The build whose own records added most to a council's six measures, or null if none added any. */
export function biggestBuild(state: BoardState, council: CouncilCode): string | null {
  const sums = new Map<string, number>();
  for (const c of state.ledger) {
    if (c.council !== council || !MEASURES.has(c.quantity) || c.cause.kind !== "project") continue;
    sums.set(c.cause.project, (sums.get(c.cause.project) ?? 0) + c.delta);
  }
  let best: string | null = null, top = 0;
  for (const [p, d] of [...sums].sort((a, b) => a[0].localeCompare(b[0]))) if (d > top) { best = p; top = d; }
  return best;
}

/**
 * The council that rose most over all six measures, 2026 to 2050. In a hard future where every
 * council fell, the one that fell least: the screen then says it held up best.
 */
export function liftedMost(model: BoardModel, state: BoardState, first: Frame, last: Frame): LiftedMost | null {
  const top = changes(model, first, last, "all").sort((a, b) => b.delta - a.delta || a.code.localeCompare(b.code))[0];
  return top ? { council: top.code, from: top.from, to: top.to, project: biggestBuild(state, top.code) } : null;
}

/** The measure whose average over the board's councils rose most (or fell least), 2026 to 2050. */
export function roseMost(model: BoardModel, first: Frame, last: Frame): RoseMost | null {
  const codes = model.game.councils.filter((c) => first.councils[c] && last.councils[c]);
  if (!codes.length) return null;
  const avg = (f: Frame, m: MeasureId) => codes.reduce((a, c) => a + f.councils[c]!.measures[m], 0) / codes.length;
  return MEASURE_IDS.map((measure) => ({ measure, from: avg(first, measure), to: avg(last, measure) }))
    .sort((a, b) => (b.to - b.from) - (a.to - a.from))[0]!;
}

/** One thing kept, most concrete first; with nothing kept, the nearest miss. */
export function keptOrNearest(model: BoardModel, state: BoardState): Kept | null {
  const off = calledOffOf(model, state)[0];
  if (off) return { kind: "calledOff", line: off };
  const deal = dealsOf(model, state).find((d) => d.kept);
  if (deal) return { kind: "deal", line: deal };
  const promise = promiseOf(model, state);
  if (promise?.kept) return { kind: "promise", promise };
  const near = state.election.records.filter((r) => r.result === "lost").sort((a, b) => b.peopleShare - a.peopleShare)[0];
  if (near) return { kind: "nearElection", year: near.year, share: near.peopleShare };
  return promise?.kept === false ? { kind: "promiseMissed", promise } : null;
}

export function bestOf(model: BoardModel, state: BoardState, frames: Frame[]): Best {
  const first = frames[0], last = frames[frames.length - 1];
  if (!first || !last) return { lifted: null, rose: null, kept: keptOrNearest(model, state) };
  return { lifted: liftedMost(model, state, first, last), rose: roseMost(model, first, last), kept: keptOrNearest(model, state) };
}
