/**
 * The range of results, Luke's note 5 (docs/design/luke-notes.md, "Results feel same same but
 * different", targets agreed 28 Nov 2026): doing nothing costs, careless play holds about level,
 * good play gains, the best is high and rare, and a hard future and a kind one part the same play.
 * Every figure is a result less the 2026 board's, in points out of 100, and every target is a game
 * rule the balance bots check, not a fact about Wales.
 *
 * Who plays what: Autopilot is doing nothing, Random and Scatter are careless (read together, as
 * two samples of one kind of play), Skilled and the branch bots are good (each one), and Skilled's
 * top tenth is the best.
 *
 * Hard and kind futures: the futures are ranked by Autopilot's median result in each (doing
 * nothing is the plainest yardstick of the world a game number draws). The hard future is the one
 * where Autopilot ends lowest, the kind future the one where it ends highest. Every bot is read on
 * the same two futures.
 */
import type { RunResult } from "./bots-balance";
import { byBot, median, percentile } from "./bots-balance";
import type { Row } from "./bots-marks";
import type { FutureId } from "./types";

/** Item 5's targets, in points out of 100 against 2026: a [low, high] band each. "About" is read as give or take 2 (3 in a hard or kind future). */
export const RANGE_TARGETS = {
  nothing: { all: [-8, -4], hard: [-15, -9], kind: [-3, 3] },
  careless: { all: [-3, 3], hard: [-11, -5] },
  good: [8, 15],
  /** Skilled's top tenth in a kind future, at least; and the share of all Skilled runs that reach it, at most. */
  best: { kind: 20, rareShare: 0.15 },
  /** Kind future less hard future, the same play. */
  apart: [8, 12],
} as const;

/** The bots item 5 reads, by role. */
export const RANGE_BOTS = { nothing: ["autopilot"], careless: ["random", "scatter"], best: "skilled" } as const;
const goodBots = (runs: RunResult[]): string[] => ["skilled", ...new Set(runs.filter((r) => r.bot.startsWith("branch-")).map((r) => r.bot))];

const fmt = (v: number, d = 1): string => (Number.isFinite(v) ? (v > 0 ? "+" : "") + v.toFixed(d) : "n/a");
const within = (v: number, band: readonly [number, number] | readonly number[]): boolean | null => (Number.isFinite(v) ? v >= band[0]! && v <= band[1]! : null);
const allOf = (xs: (boolean | null)[]): boolean | null => (xs.some((x) => x === null) ? null : xs.every(Boolean));
const gainOf = (r: RunResult): number => r.result - r.startScore;

/** The hard and kind futures (see the header), or null when the runs hold fewer than two futures. */
export function hardAndKind(runs: RunResult[]): { hard: FutureId; kind: FutureId } | null {
  const yardstick = byBot(runs, "autopilot").length ? byBot(runs, "autopilot") : runs;
  const futures = [...new Set(yardstick.map((r) => r.future))]
    .map((f) => ({ f, m: median(yardstick.filter((r) => r.future === f).map(gainOf)) }))
    .sort((a, b) => a.m - b.m || a.f.localeCompare(b.f));
  return futures.length >= 2 ? { hard: futures[0]!.f, kind: futures[futures.length - 1]!.f } : null;
}

/** One bot's median result less 2026: in all its runs, in the hard future, in the kind one. */
export interface BotRange { bot: string; all: number; hard: number; kind: number }

export function botRanges(runs: RunResult[]): BotRange[] {
  const split = hardAndKind(runs);
  return [...new Set(runs.map((r) => r.bot))].map((bot) => {
    const rs = byBot(runs, bot);
    const inFuture = (f: FutureId | undefined) => median(rs.filter((r) => r.future === f).map(gainOf));
    return { bot, all: median(rs.map(gainOf)), hard: inFuture(split?.hard), kind: inFuture(split?.kind) };
  });
}

/** The item 5 rows of the balance table. */
export function rangeRows(runs: RunResult[]): Row[] {
  const rows: Row[] = [];
  const row = (claim: string, measure: string, value: string, mark: string, pass: boolean | null) => rows.push({ claim, measure, value, mark, pass });
  const split = hardAndKind(runs);
  const ranges = botRanges(runs);
  const of = (bot: string): BotRange => ranges.find((r) => r.bot === bot) ?? { bot, all: NaN, hard: NaN, kind: NaN };
  const band = (b: readonly number[]) => `${b[0]} to ${b[1]}`;
  const T = RANGE_TARGETS;
  const futures = split ? `hard ${split.hard}, kind ${split.kind}` : "one future";

  const ap = of("autopilot");
  row("Doing nothing costs (note 5)", `Autopilot median less 2026: all; hard future; kind future (${futures})`, `${fmt(ap.all)}; ${fmt(ap.hard)}; ${fmt(ap.kind)}`,
    `${band(T.nothing.all)}; ${band(T.nothing.hard)}; ${band(T.nothing.kind)}`, allOf([within(ap.all, T.nothing.all), within(ap.hard, T.nothing.hard), within(ap.kind, T.nothing.kind)]));

  // Careless play is one kind of play sampled by two bots, so its mark reads their runs together.
  const careless = runs.filter((r) => (RANGE_BOTS.careless as readonly string[]).includes(r.bot));
  const cAll = median(careless.map(gainOf));
  const cHard = median(careless.filter((r) => r.future === split?.hard).map(gainOf));
  const each = RANGE_BOTS.careless.map(of).map((c) => `${c.bot} ${fmt(c.all)}; ${fmt(c.hard)}`).join(", ");
  row("Careless play holds about level (note 5)", `${RANGE_BOTS.careless.join(" and ")} together: median less 2026, all; hard future (${each})`,
    `${fmt(cAll)}; ${fmt(cHard)}`, `${band(T.careless.all)}; ${band(T.careless.hard)}`, allOf([within(cAll, T.careless.all), within(cHard, T.careless.hard)]));

  const good = goodBots(runs).map(of).filter((g) => Number.isFinite(g.all)).sort((a, b) => a.all - b.all);
  const lo = good[0], hi = good[good.length - 1];
  row("Good play gains (note 5)", "Skilled and branch bots: median less 2026, lowest to highest",
    lo && hi ? `${fmt(lo.all)} (${lo.bot}) to ${fmt(hi.all)} (${hi.bot})` : "n/a", band(T.good), lo && hi ? !!(within(lo.all, T.good) && within(hi.all, T.good)) : null);

  const sk = byBot(runs, RANGE_BOTS.best);
  const topKind = percentile(sk.filter((r) => r.future === split?.kind).map(gainOf), 90);
  const rare = sk.length ? sk.filter((r) => gainOf(r) >= T.best.kind).length / sk.length : NaN;
  row("The best is high and rare (note 5)", `Skilled's top tenth in the kind future; share of Skilled runs at +${T.best.kind} or more`, `${fmt(topKind)}; ${Number.isFinite(rare) ? rare.toFixed(2) : "n/a"}`,
    `>= +${T.best.kind}; above 0 and <= ${T.best.rareShare}`, Number.isFinite(topKind) && Number.isFinite(rare) ? topKind >= T.best.kind && rare > 0 && rare <= T.best.rareShare : null);

  const players = [...RANGE_BOTS.nothing, ...RANGE_BOTS.careless, ...goodBots(runs)].map(of).filter((b) => Number.isFinite(b.kind - b.hard));
  const gaps = players.map((b) => ({ bot: b.bot, gap: b.kind - b.hard })).sort((a, b) => a.gap - b.gap);
  const mid = median(gaps.map((g) => g.gap));
  row("Hard and kind futures part the same play (note 5)", "kind future less hard future, median over the bots above (narrowest to widest)",
    gaps.length ? `${fmt(mid)} (${fmt(gaps[0]!.gap)} ${gaps[0]!.bot} to ${fmt(gaps[gaps.length - 1]!.gap)} ${gaps[gaps.length - 1]!.bot})` : "n/a", band(T.apart), within(mid, T.apart));
  return rows;
}

/** Each bot's median result less 2026, all and by future, as Markdown for the log. */
export function rangeMarkdown(runs: RunResult[]): string {
  const split = hardAndKind(runs);
  return [
    `Futures: hard is ${split?.hard ?? "n/a"}, kind is ${split?.kind ?? "n/a"} (ranked by Autopilot's median in each).`,
    "",
    "| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |",
    "|---|---|---|---|---|",
    ...botRanges(runs).map((b) => `| ${b.bot} | ${fmt(b.all)} | ${fmt(b.hard)} | ${fmt(b.kind)} | ${fmt(b.kind - b.hard)} |`),
  ].join("\n");
}
