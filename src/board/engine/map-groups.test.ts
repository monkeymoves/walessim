/**
 * Map groups and board sizes (v3-wales.md section 2, ADR 0020): a part backs you when councils
 * holding more than half its people do; a win needs P4 `win_groups` parts and a strong win every
 * part but P4 `strong_groups_missing`; the election says the count by part, and "the lowest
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
import { groupCounts, groupsForStrongWin, groupsForWin, groupsWin, groupsWinWell, mapGroupOf } from "./map-groups";
import { countBacking, election, peopleShares, seedPeople } from "./people";
import { param } from "./rules";
import { lowestCount } from "./score";
import { setParam, withCard } from "./test-cards";
import { playGame } from "./test-play";
import type { BoardModel } from "./types";
import { RULE_IDS } from "./types";

const { merthyr, rct, cardiff } = FIXTURE_COUNCILS;

/** The three council fixture read as two map groups: the valleys (Merthyr Tydfil, Rhondda Cynon Taf) and the city. */
function grouped(missing?: number, win?: number): BoardModel {
  const m = boardFixture();
  m.game = { ...m.game, areas: { ...m.game.areas, valleys_group: [merthyr, rct], city_group: [cardiff] }, map_groups: [{ id: "valleys_group", name: m.game.region }, { id: "city_group", name: m.game.region }] };
  if (missing === undefined && win === undefined) return m;
  const p4 = Object.fromEntries(Object.entries(m.rules.find((r) => r.id === "P4")!.params).map(([k, p]) => [k, p.default]));
  return withCard(m, "P4", { ...p4, ...(missing === undefined ? {} : { strong_groups_missing: missing }), ...(win === undefined ? {} : { win_groups: win }) });
}

function backing(model: BoardModel, backers: string[]) {
  const s = handState(model);
  seedPeople(ctxOf(model, s));
  for (const c of model.game.councils) s.councils[c]!.backing = backers.includes(c) ? 6 : 3;
  return s;
}

describe("map groups and a strong win", () => {
  it("count each group's backers, and a group backs you when councils holding more than half its people do", () => {
    const m = grouped();
    expect(mapGroupOf(m, rct)).toBe("valleys_group");
    // Rhondda Cynon Taf holds most of the valleys' people, Merthyr Tydfil far fewer
    expect(groupCounts(m, [rct, cardiff]).map((g) => [g.id, g.backers, g.councils, g.backs])).toEqual([["valleys_group", 1, 2, true], ["city_group", 1, 1, true]]);
    expect(groupCounts(m, [merthyr, cardiff]).map((g) => g.backs)).toEqual([false, true]);
    expect(groupCounts(m, [merthyr, rct]).map((g) => g.backs)).toEqual([true, false]);
    for (const g of groupCounts(m, [merthyr])) expect(g.people).toBeGreaterThanOrEqual(0);
    expect(groupCounts(boardFixture(), [cardiff])).toEqual([]);
  });

  it("a win needs `win_groups` parts as well as more than half the people", () => {
    const share = peopleShares(boardFixture());
    expect(groupsForWin(grouped())).toBe(0);
    const two = grouped(undefined, 2);
    expect(groupsForWin(two)).toBe(2);
    // the city alone holds more than half the people but is one part of two
    expect(share[cardiff]!).toBeGreaterThan(0.5);
    expect(groupsWin(two, [cardiff])).toBe(false);
    expect(countBacking(two, backing(two, [cardiff])).result).toBe("lost");
    expect(countBacking(grouped(), backing(grouped(), [cardiff])).result).toBe("win");
    expect(countBacking(two, backing(two, [rct, cardiff])).result).not.toBe("lost");
  });

  it("need people and parts: enough people without a part behind you is a win, not a strong one", () => {
    const share = peopleShares(boardFixture());
    expect(share[rct]! + share[cardiff]!).toBeGreaterThan(param(boardFixture(), RULE_IDS.election, "strong_share"));
    expect(countBacking(boardFixture(), backing(boardFixture(), [rct, cardiff])).result).toBe("strong_win");
    const strict = grouped();
    setParam(strict, "P4", "strong_share", 0.6);
    expect(groupsForStrongWin(strict)).toBe(2);
    // Merthyr Tydfil and Cardiff hold over 0.6 of the people, but not most of the valleys' people
    expect(share[merthyr]! + share[cardiff]!).toBeGreaterThan(0.6);
    expect(countBacking(strict, backing(strict, [merthyr, cardiff])).result).toBe("win");
    expect(countBacking(strict, backing(strict, [merthyr, rct, cardiff])).result).toBe("strong_win");
    const lenient = grouped(1);
    expect(groupsForStrongWin(lenient)).toBe(1);
    expect(countBacking(lenient, backing(lenient, [rct, cardiff])).result).toBe("strong_win");
  });

  it("over whole games, every win has enough parts, every strong win more, and the election view lists each part", () => {
    let strong = 0;
    for (const model of [grouped(), grouped(1), grouped(undefined, 2), boardFixtureTwo()]) {
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const { state } = playGame(model, n, model.starts[n % model.starts.length]!.id, 3);
        for (const r of state.election.records) {
          if (r.result === "strong_win") {
            strong++;
            expect(groupsWinWell(model, r.backers), `${model.game.board} game ${n} ${r.year}`).toBe(true);
            expect(r.peopleShare).toBeGreaterThanOrEqual(param(model, RULE_IDS.election, "strong_share"));
          }
          if (r.result !== "lost") expect(groupsWin(model, r.backers), `${model.game.board} game ${n} ${r.year}`).toBe(true);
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
