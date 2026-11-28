/**
 * Map groups and board sizes (v3-wales.md section 2): a strong win needs most councils in every
 * map group but P4 `strong_groups_missing`, the election says the count by group, and "the lowest
 * councils" are a share of the board. Checked over whole games, so a later change that breaks
 * the rule is caught.
 */
import { describe, expect, it } from "vitest";
import { boardCount } from "./areas";
import { holds } from "./conditions";
import { effectTargets } from "./effects";
import { boardFixture, FIXTURE_COUNCILS } from "./fixture";
import { boardFixtureTwo } from "./fixture-two";
import { ctxOf, handState } from "./hand-state";
import { groupCounts, groupsForStrongWin, groupsWinWell, mapGroupOf } from "./map-groups";
import { countBacking, election, peopleShares, seedPeople } from "./people";
import { param } from "./rules";
import { lowestCount } from "./score";
import { setParam, withCard } from "./test-cards";
import { playGame } from "./test-play";
import type { BoardModel } from "./types";
import { RULE_IDS } from "./types";

const { merthyr, rct, cardiff } = FIXTURE_COUNCILS;

/** The three council fixture read as two map groups: the valleys (Merthyr Tydfil, Rhondda Cynon Taf) and the city. */
function grouped(missing?: number): BoardModel {
  const m = boardFixture();
  m.game = { ...m.game, areas: { ...m.game.areas, valleys_group: [merthyr, rct], city_group: [cardiff] }, map_groups: [{ id: "valleys_group", name: m.game.region }, { id: "city_group", name: m.game.region }] };
  return missing === undefined ? m : withCard(m, "P4", { ...Object.fromEntries(Object.entries(m.rules.find((r) => r.id === "P4")!.params).map(([k, p]) => [k, p.default])), strong_groups_missing: missing });
}

function backing(model: BoardModel, backers: string[]) {
  const s = handState(model);
  seedPeople(ctxOf(model, s));
  for (const c of model.game.councils) s.councils[c]!.backing = backers.includes(c) ? 6 : 3;
  return s;
}

describe("map groups and a strong win", () => {
  it("count each group's backers, and a group backs you when most of its councils do", () => {
    const m = grouped();
    expect(mapGroupOf(m, rct)).toBe("valleys_group");
    expect(groupCounts(m, [rct, cardiff]).map((g) => [g.id, g.backers, g.councils, g.most])).toEqual([["valleys_group", 1, 2, false], ["city_group", 1, 1, true]]);
    expect(groupCounts(m, [merthyr, rct]).map((g) => g.most)).toEqual([true, false]);
    expect(groupCounts(boardFixture(), [cardiff])).toEqual([]);
  });

  it("need people and groups: two thirds of the people in one group alone is a win, not a strong one", () => {
    const share = peopleShares(boardFixture());
    expect(share[rct]! + share[cardiff]!).toBeGreaterThan(param(boardFixture(), RULE_IDS.election, "strong_share"));
    expect(countBacking(boardFixture(), backing(boardFixture(), [rct, cardiff])).result).toBe("strong_win");
    const strict = grouped();
    expect(groupsForStrongWin(strict)).toBe(2);
    expect(countBacking(strict, backing(strict, [rct, cardiff])).result).toBe("win");
    expect(countBacking(strict, backing(strict, [merthyr, rct, cardiff])).result).toBe("strong_win");
    const lenient = grouped(1);
    expect(groupsForStrongWin(lenient)).toBe(1);
    expect(countBacking(lenient, backing(lenient, [rct, cardiff])).result).toBe("strong_win");
  });

  it("over whole games, every strong win has most councils in enough groups, and the election view lists each group", () => {
    let strong = 0;
    for (const model of [grouped(), grouped(1), boardFixtureTwo()]) {
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const { state } = playGame(model, n, model.starts[n % model.starts.length]!.id, 3);
        for (const r of state.election.records) {
          if (r.result === "strong_win") {
            strong++;
            expect(groupsWinWell(model, r.backers), `${model.game.board} game ${n} ${r.year}`).toBe(true);
            expect(r.peopleShare).toBeGreaterThanOrEqual(param(model, RULE_IDS.election, "strong_share"));
          }
        }
        const view = election(model, state);
        expect(view.groups.map((g) => g.id)).toEqual(model.game.map_groups.map((g) => g.id));
        expect(view.groups.reduce((a, g) => a + g.councils, 0)).toBe(model.game.councils.length);
      }
    }
    expect(strong).toBeGreaterThan(0);
  });
});

describe("board sizes", () => {
  it("weigh the lowest three in ten councils: 3 of 10, 7 of 22, at least one, never more than the board", () => {
    const m = structuredClone(boardFixture());
    setParam(m, "G1", "lowest_share", 0.3);
    const sized = (n: number) => ({ ...m, game: { ...m.game, councils: Array.from({ length: n }, (_, i) => `W${i}`) } });
    expect([2, 4, 5, 6, 10, 22].map((n) => lowestCount(sized(n)))).toEqual([1, 1, 2, 2, 3, 7]);
    expect(lowestCount(boardFixture())).toBe(3);
    expect(boardCount(sized(10), 0)).toBe(0);
    expect(boardCount(sized(10), 2)).toBe(10);
  });
});

describe("area conditions and area targets (shared content names an area, never a flag only one board means)", () => {
  it("hold in exactly the councils of that area on each board, and nowhere for an area the board lacks", () => {
    for (const model of [boardFixture(), boardFixtureTwo(), grouped()]) {
      const s = handState(model);
      for (const area of [...Object.keys(model.game.areas), "nowhere"]) {
        for (const code of model.game.councils) {
          const inIt = (model.game.areas[area] ?? []).includes(code);
          expect(holds(model, s, code, { kind: "area", area }), `${model.game.board} ${area} ${code}`).toBe(inIt);
          expect(holds(model, s, code, { kind: "area", area, not: true })).toBe(!inIt);
        }
        const targets = effectTargets(model, s, { kind: "measure", measure: "work", points: 1, where: "area", area }, { councils: [model.game.councils[0]!] }).map((t) => t.council);
        expect(targets.sort(), `${model.game.board} ${area}`).toEqual([...(model.game.areas[area] ?? [])].sort());
      }
    }
  });
});
