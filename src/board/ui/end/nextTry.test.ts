// What to try next time (hour round): over many played games, on the fixture with and without map
// groups, the line is true of the game it is shown for, and its words exist in both languages.
import { describe, expect, it } from "vitest";
import * as api from "../../engine/api";
import type { BoardModel } from "../../engine/api";
import { playForTest } from "../testPlay";
import { hasKey } from "../lang";
import { nextTry } from "./nextTry";

const { merthyr, rct, cardiff } = api.FIXTURE_COUNCILS;

function grouped(): BoardModel {
  const m = api.boardFixture();
  m.game = {
    ...m.game,
    areas: { ...m.game.areas, valleys: [merthyr, rct], city: [cardiff] },
    map_groups: [{ id: "valleys", name: { en: "The valleys", cy: "Y cymoedd" } }, { id: "city", name: { en: "The city", cy: "Y ddinas" } }],
  };
  return m;
}

const plain = api.boardFixture();
const boards: [string, BoardModel][] = [["plain", plain], ["grouped", grouped()]];

describe("what to try next time", () => {
  for (const [label, model] of boards) {
    it(`is true of every game it is shown for (${label})`, () => {
      const kinds = new Set<string>();
      for (let i = 0; i < 8; i++) {
        const s = playForTest(model, 500 + i, model.starts[i % model.starts.length]!.id);
        const backs = new Set(api.election(model, s).councils.filter((c) => c.backs).map((c) => c.code));
        const built = new Set(s.projects.map((p) => model.projects.find((d) => d.id === p.project)!.branch));
        const n = nextTry(model, s);
        kinds.add(n?.kind ?? "none");
        if (n?.kind === "group") {
          const g = model.game.map_groups.find((x) => x.name.en === n.name.en)!;
          expect(model.game.areas[g.id]!.some((c) => backs.has(c))).toBe(false);
          expect(n.of).toBe(model.game.areas[g.id]!.length);
        } else {
          // with no cold group, every group has a backer at the end
          for (const g of model.game.map_groups) expect(model.game.areas[g.id]!.some((c) => backs.has(c))).toBe(true);
          if (n?.kind === "branch") expect(built.has(n.branch)).toBe(false);
          else expect(model.branches.every((b) => built.has(b.id))).toBe(true);
        }
      }
      if (label === "plain") expect(kinds.has("group")).toBe(false);
    });
  }

  it("names the first branch never built when no group is cold", () => {
    const s = playForTest(plain, 501);
    // the same ended game with only its first branch's projects kept
    const first = s.projects.filter((p) => plain.projects.find((d) => d.id === p.project)!.branch === plain.branches[0]!.id);
    expect(first.length).toBeGreaterThan(0);
    const n = nextTry(plain, { ...s, projects: first });
    expect(n).toEqual({ kind: "branch", branch: plain.branches[1]!.id });
  });

  it("has its words", () => {
    for (const k of ["again.title", "again.group", "again.branch", "again.pick", "again.same", "again.go", "again.prompt", "again.note"]) {
      expect(hasKey(`boardend.${k}`)).toBe(true);
    }
  });
});
