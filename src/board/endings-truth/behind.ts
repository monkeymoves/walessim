/**
 * The place furthest behind checks of endings-truth.test.ts (playtest 11, must-fix 12): the end
 * screen's record row names the council furthest behind in 2026 and in 2050, so no summary or
 * evidence line may say the gap closed, or that the places furthest behind are better off, beside
 * a row where that council fell; and an ending about the places furthest behind names the council
 * that row names, moved the ending's way.
 * Test support only: called inside that file's describe, on the games it plays once.
 */
import { expect, it } from "vitest";
import { furthestBehind } from "../engine/end-conditions";
import { behindOf } from "../engine/endings";
import { meanChange } from "../engine/endings-evidence";
import { fill, type Truth } from "./games";
import type { Text } from "../engine/types";

const CLOSED = /\bgap\b[^.]*\b(closed|smallest|narrower|smaller)\b/i;
const BETTER = /\bfurthest behind\b[^.]*\bbetter off\b/i;
const FELL = /\bfurthest behind\b[^.]*\b(fell|worse)\b/i;

export function behindChecks(truth: () => Truth): void {
  it("no line says the gap closed or the furthest behind are better off when the place furthest behind fell", () => {
    const { model, games } = truth();
    for (const g of games) {
      const then = furthestBehind(model, g.state.history[0]!.councils);
      const now = furthestBehind(model, g.state.councils);
      const lines = [g.end.summary.en, ...g.end.evidence.map((l) => fill(l.say.vars!.line as Text, l.say.vars!))];
      for (const l of lines) {
        if (CLOSED.test(l) || BETTER.test(l)) expect(now, `${g.label}: "${l}" beside ${then.toFixed(2)} to ${now.toFixed(2)}`).toBeGreaterThanOrEqual(then);
        if (FELL.test(l)) expect(now, `${g.label}: "${l}" beside ${then.toFixed(2)} to ${now.toFixed(2)}`).toBeLessThan(then);
      }
    }
  });

  it("an ending about the places furthest behind names the council the record row names, moved its way", () => {
    const { model, games } = truth();
    let seen = 0;
    for (const g of games) {
      const def = model.endings.find((e) => e.id === g.end.id)!;
      const code = behindOf(model, g.state, def);
      if (!code) continue;
      const higher = def.when.some((c) => c.kind === "lowest_three" && c.vs_2026 === "higher");
      if (!higher) continue;
      seen++;
      expect(meanChange(g.state, code), `${g.label}: ${code}`).toBeGreaterThan(0);
      expect(g.end.evidence.some((l) => l.council === code), `${g.label}: evidence names ${code}`).toBe(true);
    }
    expect(seen, "games that ended in The comeback").toBeGreaterThanOrEqual(1);
  });
}
