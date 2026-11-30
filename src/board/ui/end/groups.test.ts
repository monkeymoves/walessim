// The end screen by group (All Wales): checked over whole games on the fixture given two map
// groups, the way a board.yaml gives them, and on a board without groups.
import { describe, expect, it } from "vitest";
import * as api from "../../engine/api";
import type { BoardModel } from "../../engine/api";
import { playForTest } from "../testPlay";
import { backingByGroup, groupsAtEnd } from "./groups";
import { meanOf } from "./view";

const { merthyr, rct, cardiff } = api.FIXTURE_COUNCILS;

/** The fixture with two map groups, as a board with groups compiles them. */
function grouped(): BoardModel {
  const m = api.boardFixture();
  m.game = {
    ...m.game,
    areas: { ...m.game.areas, valleys: [merthyr, rct], city: [cardiff] },
    map_groups: [{ id: "valleys", name: { en: "The valleys", cy: "Y cymoedd" } }, { id: "city", name: { en: "The city", cy: "Y ddinas" } }],
  };
  return m;
}

describe("the end by group", () => {
  const model = grouped();
  const games = [1, 2, 3, 4, 5, 6].map((n) => playForTest(model, n));

  it("puts every council in exactly one group, and counts the backers of each", () => {
    for (const s of games) {
      const frames = api.frames(model, s);
      const backers = api.election(model, s).councils.filter((c) => c.backs).map((c) => c.code);
      const rows = groupsAtEnd(model, frames[0]!, frames[frames.length - 1]!, backers);
      expect(rows.map((r) => r.id)).toEqual(["valleys", "city"]);
      expect(rows.flatMap((r) => r.councils.map((c) => c.code)).sort()).toEqual([...model.game.councils].sort());
      expect(rows.reduce((a, r) => a + r.backing, 0)).toBe(backers.length);
      for (const r of rows) {
        expect(r.of).toBe(r.councils.length);
        expect(r.delta).toBeCloseTo(r.to - r.from, 9);
        // a group's score lies between its lowest and highest council
        const tos = r.councils.map((c) => c.to);
        expect(r.to).toBeGreaterThanOrEqual(Math.min(...tos) - 1e-9);
        expect(r.to).toBeLessThanOrEqual(Math.max(...tos) + 1e-9);
        expect(r.councils.find((c) => c.code === r.lowest)!.to).toBe(Math.min(...tos));
        // councils by change, largest first
        const d = r.councils.map((c) => Math.abs(c.delta));
        expect(d).toEqual([...d].sort((a, b) => b - a));
        for (const c of r.councils) expect(c.to).toBeCloseTo(meanOf(frames[frames.length - 1]!.councils[c.code]!), 9);
      }
    }
  });

  it("follows the Then and now picker: a group's value is its councils' value on that lens", () => {
    const s = games[0]!;
    const frames = api.frames(model, s);
    for (const by of ["work", "young"] as const) {
      const rows = groupsAtEnd(model, frames[0]!, frames[frames.length - 1]!, [], by);
      for (const r of rows) for (const c of r.councils) expect(c.to).toBeCloseTo(by === "young" ? frames[frames.length - 1]!.councils[c.code]!.young : frames[frames.length - 1]!.councils[c.code]!.measures.work, 9);
    }
  });

  it("reads every election's backers by group, and says which groups it carried", () => {
    for (const s of games) {
      for (const rec of s.election.records) {
        const lines = backingByGroup(model, rec.backers);
        expect(lines.reduce((a, l) => a + l.n, 0)).toBe(rec.backers.length);
        // a part backs you when its backers hold more than half its people (ADR 0020)
        const pop = (c: string) => model.councils.find((d) => d.code === c)?.real.pop ?? 0;
        for (const l of lines) {
          const codes = model.game.areas[l.id]!;
          const behind = codes.filter((c) => rec.backers.includes(c)).reduce((a, c) => a + pop(c), 0);
          expect(l.backs, l.id).toBe(behind * 2 > codes.reduce((a, c) => a + pop(c), 0));
        }
      }
    }
  });

  it("gives no rows on a board without groups", () => {
    const plain = api.boardFixture();
    const s = games[0]!;
    const frames = api.frames(plain, s);
    expect(groupsAtEnd(plain, frames[0]!, frames[frames.length - 1]!, [])).toEqual([]);
    expect(backingByGroup(plain, [rct])).toEqual([]);
  });
});
