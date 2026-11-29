/**
 * The stop budget (v3-wales.md section 2: stops do not grow with councils). A board may gather
 * warnings (`game.stops.warning.lines_max`) and send all but `per_year` warning stops a year to the
 * ticker; without it, one stop for each warning, as on the South East. Checked over whole games.
 */
import { describe, expect, it } from "vitest";
import { pausesOf } from "./bots-balance";
import { warnedAt } from "./events";
import { boardFixture } from "./fixture";
import { boardFixtureTwo } from "./fixture-two";
import { playGame } from "./test-play";
import { yearOfStep } from "./time";
import type { BoardModel, StepReport } from "./types";

function budgeted(base: BoardModel, perYear: number, lines: number): BoardModel {
  const m = structuredClone(base);
  m.game.stops = { ...m.game.stops, warning: { on: true, per_year: perYear, lines_max: lines } };
  return m;
}

const warnings = (reports: StepReport[]) => reports.flatMap((r) => r.stops.filter((s) => s.kind === "warning").map((s) => ({ r, s })));

describe("warnings and the stop budget", () => {
  it("without a budget: one stop for each warning, raised in the step it was warned", () => {
    const model = boardFixture();
    for (const n of [1, 2, 3, 4, 5]) {
      const { state, reports } = playGame(model, n, "warm-homes");
      // an event called off where it was protected was warned too (events-protect.ts)
      const all = [...state.events, ...(state.calledOff ?? [])];
      for (const { r, s } of warnings(reports)) {
        expect(s.lines).toBeUndefined();
        expect(s.ticker).toBeUndefined();
        expect(s.say.key).toBe("board.stop.warning");
        // the event it warned of landed (or was called off) later, warned in the step the clock moved to
        expect(all.some((e) => e.event === s.ref && warnedAt(model, e) === r.step + 1), `${s.ref} at ${r.step}`).toBe(true);
      }
    }
  });

  it("with a budget: one stop a step with a line for each warning, and at most per_year a year pause the clock", () => {
    for (const base of [boardFixture(), boardFixtureTwo()]) {
      const plain = base;
      const model = budgeted(base, 1, 2);
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const plainReports = playGame(plain, n, "warm-homes").reports;
        const before = warnings(plainReports);
        const { reports } = playGame(model, n, "warm-homes");
        const after = warnings(reports);
        // the same warnings, gathered by step
        expect(after.reduce((a, x) => a + (x.s.say.vars?.n as number), 0)).toBe(before.length);
        const byYear = new Map<number, number>();
        for (const { r, s } of after) {
          expect(reports.filter((x) => x.step === r.step).flatMap((x) => x.stops).filter((x) => x.kind === "warning")).toHaveLength(1);
          expect(s.say.key).toBe("board.stop.warning.gathered");
          expect(s.lines!.length).toBeLessThanOrEqual(2);
          expect(s.lines!.length).toBe(Math.min(2, s.say.vars?.n as number));
          if (!s.ticker) byYear.set(yearOfStep(model, r.step + 1), (byYear.get(yearOfStep(model, r.step + 1)) ?? 0) + 1);
        }
        for (const [year, count] of byYear) expect(count, `game ${n} ${year}`).toBeLessThanOrEqual(1);
        expect(pausesOf(model, reports)).toBeLessThanOrEqual(pausesOf(plain, plainReports));
      }
    }
  });

  it("names each warning's map group on a board that has them", () => {
    const model = budgeted(boardFixtureTwo(), 2, 3);
    const lines = [1, 2, 3, 4].flatMap((n) => warnings(playGame(model, n, "warm-homes").reports).flatMap(({ s }) => s.lines ?? []));
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) {
      expect(l.key).toBe("board.stop.warning.line_group");
      expect(l.vars?.group).toBeDefined();
    }
  });
});
