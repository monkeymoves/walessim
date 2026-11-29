import { describe, expect, it } from "vitest";
import type { RunResult } from "./bots-balance";
import { botRanges, hardAndKind, rangeMarkdown, rangeRows } from "./bots-marks-range";

/** A made-up run: only the fields the range marks read matter. */
const run = (bot: string, game: number, future: string, gain: number): RunResult => ({
  bot, game, start: "s", future, ending: "e", result: 45 + gain, life: 45, startScore: 45, keystones: [], keystoneBranches: [], projects: 0,
  vector: [], vector2034: [], measures: [], edgeYoung: 0, youngRatio: { min: 1, max: 1 }, tips: 0, risen: [], electionsLost: 0, elections: 5,
  recovered: null, lowestChange: 0, lowestRose: false, chapters: [], strongWins: 0,
});

/** Many games over four futures; each bot's gain is its level plus the future's tilt plus a little noise. */
function games(levels: Record<string, number>, tilt: Record<string, number>): RunResult[] {
  const futures = Object.keys(tilt);
  return Array.from({ length: 80 }, (_, i) => i + 1).flatMap((g) => {
    const f = futures[g % futures.length]!;
    return Object.entries(levels).map(([bot, level]) => run(bot, g, f, level + tilt[f]! + ((g * 7) % 5 - 2) * 0.3 + (bot === "skilled" && g % 20 === 3 ? 6 : 0)));
  });
}

const tilt = { wet: -5, squeeze: -2, work: 1, quiet: 5 };
const onTarget = { autopilot: -6, random: 0, scatter: 0, skilled: 13, "branch-a": 10, "branch-b": 9 };

describe("the range marks of Luke's note 5", () => {
  it("names the hard and kind futures by Autopilot's median, whichever bot is read", () => {
    expect(hardAndKind(games(onTarget, tilt))).toEqual({ hard: "wet", kind: "quiet" });
    expect(hardAndKind(games(onTarget, { a: 0 }))).toBeNull();
    const r = botRanges(games(onTarget, tilt)).find((b) => b.bot === "random")!;
    expect(r.kind - r.hard).toBeCloseTo(10, 0);
  });

  it("passes play on Luke's targets and fails play that is all the same", () => {
    const pass = rangeRows(games(onTarget, tilt));
    expect(pass.map((r) => [r.claim, r.pass])).toEqual(pass.map((r) => [r.claim, true]));
    const same = rangeRows(games({ autopilot: 0.5, random: 4, scatter: 10, skilled: 25, "branch-a": 18, "branch-b": 16 }, { wet: -0.5, squeeze: 0, work: 0, quiet: 0.5 }));
    expect(same.map((r) => r.pass)).toEqual(same.map(() => false));
    expect(rangeMarkdown(games(onTarget, tilt))).toContain("| autopilot | -6.");
  });
});
