/**
 * The group strip and the lists by group (v3-wales.md section 2), over whole games: the chips
 * count the same backers as the top strip, every council sits in exactly one group, the builds
 * under way add up to what the board holds, a waiting mark sits only where the clock waits, and the lowest measure is the
 * lowest. Played on the real South East model cut into three groups, and on the three council
 * fixture in two groups. A board without groups has no chips and lists in one group.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BoardModel, BoardState } from "../engine/api";
import { act, advance, boardFixture, MEASURE_IDS, newBoard, options, stepsOf } from "../engine/api";
import { acceptBoardModel } from "../model";
import { backersNow } from "./electionTargets";
import { byGroup, groupChips, groupOf, groupsOf, hasGroups, siteCouncilOf, waitingCouncils } from "./groups";

const root = join(__dirname, "..", "..", "..");
const sePath = join(root, "public", "board-model.southeast.json");

/** The three council fixture in two map groups: the valleys and the city. */
function boardFixtureTwo(): BoardModel {
  const m = boardFixture();
  const city = m.game.councils.filter((c) => (m.game.areas.core ?? []).includes(c));
  const rest = m.game.councils.filter((c) => !city.includes(c));
  return { ...m, game: { ...m.game, map_groups: [{ id: "rest", name: { en: "rest", cy: "rest" } }, { id: "city", name: { en: "city", cy: "city" } }], areas: { ...m.game.areas, rest, city } } };
}

/** The real South East cut into three map groups, as All Wales cuts Wales into five. */
function groupedSouthEast(): BoardModel | null {
  if (!existsSync(sePath)) return null;
  const m = acceptBoardModel(JSON.parse(readFileSync(sePath, "utf8")));
  const cities = m.game.councils.filter((c) => (m.game.areas.core ?? []).includes(c));
  const valleys = m.game.councils.filter((c) => !cities.includes(c) && (m.game.areas.edge ?? []).includes(c));
  const rest = m.game.councils.filter((c) => !cities.includes(c) && !valleys.includes(c));
  const groups = { cities, valleys, rest };
  return {
    ...m,
    game: {
      ...m.game,
      map_groups: Object.keys(groups).map((id) => ({ id, name: { en: id, cy: id } })),
      areas: { ...m.game.areas, ...groups },
    },
  };
}

/** Every state a careless player passes through, the moments the clock is held for an answer included. */
function walk(model: BoardModel, gameNumber: number): BoardState[] {
  let s = newBoard(model, gameNumber, model.starts[gameNumber % model.starts.length]!.id);
  const out: BoardState[] = [s];
  for (let guard = 0; guard < model.game.steps * 4 && s.phase !== "ended"; guard++) {
    out.push(s);
    for (const kind of ["respond", "visit", "deal"] as const) {
      const o = options(model, s).find((x) => x.allowed && x.action.kind === kind);
      if (o) s = act(model, s, o.action);
    }
    if (guard % 2 === 0) {
      const b = options(model, s).filter((x) => x.allowed && x.action.kind === "build").sort((x, y) => x.cost - y.cost)[0];
      if (b) s = act(model, s, b.action);
    }
    if (s.phase !== "play") continue;
    s = advance(model, s, { maxSteps: stepsOf(model, 1) }).state;
  }
  out.push(s);
  return out;
}

function checkChips(model: BoardModel, s: BoardState): void {
  const chips = groupChips(model, s);
  const groups = groupsOf(model);
  expect(chips.map((c) => c.group.id)).toEqual(groups.map((g) => g.id));
  // the chips count the top strip's backers, and every council once
  expect(chips.reduce((a, c) => a + c.backing, 0)).toBe(backersNow(model, s).backers.length);
  expect(chips.reduce((a, c) => a + c.of, 0)).toBe(model.game.councils.length);
  // builds under way: every one whose site is on the board, in one group
  const building = s.projects.filter((p) => p.status === "building" && siteCouncilOf(model, p.site) !== null).length;
  expect(chips.reduce((a, c) => a + c.building, 0)).toBe(building);
  // nothing holding the clock, or a hold that names no council, marks no group, whatever is pending (check to 2034, blocker 3)
  for (const tg of [null, { kind: "play" }, { kind: "next" }, { kind: "answers", of: "law" }, { kind: "close", what: "laws" }] as const) {
    expect(groupChips(model, s, tg, model.game.councils[0]!).some((c) => c.waiting)).toBe(false);
  }
  // an event marks exactly its councils' groups, a deal its choices'
  const respond = s.pending.find((p) => p.kind === "respond");
  const asked = groupChips(model, s, { kind: "answers", of: "event" });
  for (const c of asked) expect(c.waiting).toBe(respond?.kind === "respond" && c.group.councils.some((x) => respond.councils.includes(x)));
  const deal = s.pending.find((p) => p.kind === "deal");
  for (const c of groupChips(model, s, { kind: "answers", of: "deal" })) expect(c.waiting).toBe(deal?.kind === "deal" && c.group.councils.some((x) => deal.choices.some((d) => d.council === x)));
  expect(waitingCouncils(s, { kind: "carryOn" }, model.game.councils[0]!)).toContain(model.game.councils[0]!);
  // the lowest measure is the lowest of the six
  for (const c of chips) {
    const pop = c.group.councils.reduce((a, x) => a + s.councils[x]!.pop, 0);
    for (const m of MEASURE_IDS) {
      const mean = c.group.councils.reduce((a, x) => a + s.councils[x]!.measures[m] * s.councils[x]!.pop, 0) / pop;
      expect(c.lowest.value).toBeLessThanOrEqual(mean + 1e-9);
    }
  }
}

describe("map groups", () => {
  it("leave a board without groups whole: no chips, one list", () => {
    const m = boardFixture();
    const s = newBoard(m, 1, m.starts[0]!.id);
    expect(hasGroups(m)).toBe(false);
    expect(groupChips(m, s)).toEqual([]);
    expect(groupOf(m, m.game.councils[0]!)).toBeNull();
    const rows = m.game.councils.map((code) => ({ code }));
    expect(byGroup(m, rows)).toEqual([{ group: null, rows }]);
  });

  it("put every council of the fixture in exactly one of its two groups", () => {
    const m = boardFixtureTwo();
    expect(groupsOf(m).flatMap((g) => g.councils).sort()).toEqual([...m.game.councils].sort());
  });

  it("add up over whole games on the fixture in two groups", () => {
    const m = boardFixtureTwo();
    for (const n of [1, 2, 3]) for (const s of walk(m, n)) checkChips(m, s);
  });

  const grouped = groupedSouthEast();
  it.skipIf(!grouped)("add up over whole games on the real South East in three groups, held moments included", () => {
    const m = grouped!;
    let held = 0;
    for (const n of [11, 12, 13, 14]) {
      for (const s of walk(m, n)) {
        checkChips(m, s);
        if (s.pending.length) held++;
      }
    }
    // the walk really meets moments that wait for the player
    expect(held).toBeGreaterThan(0);
  }, 60_000);

  it.skipIf(!grouped)("list every council once by group, in group order", () => {
    const m = grouped!;
    const rows = [...m.game.councils].reverse().map((code) => ({ code }));
    const lists = byGroup(m, rows);
    expect(lists.map((l) => l.group!.id)).toEqual(groupsOf(m).map((g) => g.id).filter((id) => lists.some((l) => l.group!.id === id)));
    expect(lists.flatMap((l) => l.rows.map((r) => r.code)).sort()).toEqual([...m.game.councils].sort());
  });
});
