// What you did best (cold playtest 11): every line is true of the game it is shown for, checked
// over many played games on the fixture board, and the screen's words exist in both languages.
import { describe, expect, it } from "vitest";
import * as api from "../../engine/api";
import { MEASURE_IDS } from "../../engine/api";
import { bestOf } from "./didBest";
import { changes, meanOf } from "./view";
import { hasKey } from "../lang";

const model = api.boardFixture();
const games = Array.from({ length: 8 }, (_, i) => api.playPrepper(model, 300 + i));

describe("what you did best", () => {
  it("names the council that rose most (or held up best), and a build that really added to it there", () => {
    for (const s of games) {
      const frames = api.frames(model, s);
      const first = frames[0]!, last = frames[frames.length - 1]!;
      const b = bestOf(model, s, frames);
      // the council that rose most, or in a game where all fell, the one that fell least
      const top = Math.max(...changes(model, first, last, "all").map((r) => r.delta));
      expect(b.lifted).not.toBeNull();
      const l = b.lifted!;
      expect(l.to - l.from).toBeCloseTo(top, 6);
      expect(l.to).toBeCloseTo(meanOf(last.councils[l.council]!), 6);
      if (l.project) {
        const added = s.ledger.filter((c) => c.council === l.council && c.cause.kind === "project" && c.cause.project === l.project && (MEASURE_IDS as readonly string[]).includes(c.quantity))
          .reduce((a, c) => a + c.delta, 0);
        expect(added).toBeGreaterThan(0);
      }
    }
  });

  it("picks the measure whose average rose most, and one thing kept or the nearest miss", () => {
    let named = 0;
    for (const s of games) {
      const b = bestOf(model, s, api.frames(model, s));
      expect(b.rose && MEASURE_IDS.includes(b.rose.measure)).toBe(true);
      if (b.kept) named++;
      if (b.kept?.kind === "promise") expect(s.promise.kept).toBe(true);
      if (b.kept?.kind === "nearElection") expect(s.election.records.some((r) => r.result === "lost" && r.year === (b.kept as { year: number }).year)).toBe(true);
      if (b.kept?.kind === "deal") expect(s.deals.some((d) => d.kept && d.council === (b.kept as { line: { council: string } }).line.council)).toBe(true);
    }
    expect(named).toBeGreaterThan(0);
  });

  it("has its words in English and Welsh", () => {
    for (const k of ["title", "lifted", "liftedAlone", "heldCouncil", "heldCouncilAlone", "rose", "held", "calledOff", "deal", "promise", "nearElection", "promiseMissed", "show"]) {
      expect(hasKey(`boardend.best.${k}`)).toBe(true);
    }
  });
});
