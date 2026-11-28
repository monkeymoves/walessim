/**
 * The All Wales bots and marks (v3-wales.md section 4) on a board with map groups: the group-first
 * bot and each group's rescue keep to their group, and the table's group rows judge made-up runs
 * as the design says. Board-sized marks scale with the councils.
 */
import { describe, expect, it } from "vitest";
import { inArea } from "./areas";
import { playGame } from "./bots";
import type { RunResult } from "./bots-balance";
import { runResult } from "./bots-balance";
import { balanceTable, endingsMark, PAUSES_MAX, tipsMark } from "./bots-marks";
import { groupRows } from "./bots-marks-groups";
import { groupFirst, groupRescue, groupRescueId, mostPeopleGroup, RESCUE_UNTIL } from "./bots-variants";
import { boardFixtureTwo } from "./fixture-two";
import { siteCouncils } from "./conditions";

describe("the group bots", () => {
  const model = boardFixtureTwo();

  it("group first plays the most populous group, and only builds there", () => {
    expect(mostPeopleGroup(model)).toBe("city");
    const bot = groupFirst(model)!;
    const there = new Set(inArea(model, "city"));
    for (const n of [1, 2, 3]) {
      const state = playGame(model, bot, n, model.starts[0]!.id);
      expect(state.phase).toBe("ended");
      const built = state.log.filter((e) => e.action.kind === "build");
      expect(built.length).toBeGreaterThan(0);
      for (const e of built) if (e.action.kind === "build") expect(siteCouncils(model, { site: e.action.site }).some((c) => there.has(c))).toBe(true);
    }
  });

  it("each group's rescue spends only in its group until 2038, and its runs say how that group's lowest council moved", () => {
    for (const g of model.game.map_groups) {
      const bot = groupRescue(g.id);
      expect(bot.id).toBe(groupRescueId(g.id));
      const state = playGame(model, bot, 2, model.starts[0]!.id);
      const there = new Set(inArea(model, g.id));
      for (const e of state.log) {
        if (e.action.kind !== "build" || e.at >= 4 * (RESCUE_UNTIL - model.game.first_year)) continue;
        expect(siteCouncils(model, { site: e.action.site }).some((c) => there.has(c)), `${g.id} ${e.action.project}`).toBe(true);
      }
      const r = runResult(model, bot.id, 2, state);
      expect(Object.keys(r.groupLows ?? {})).toEqual(model.game.map_groups.map((x) => x.id));
      expect(r.lowestGroup).toBeDefined();
    }
  });
});

describe("the group marks", () => {
  const run = (bot: string, game: number, x: Partial<RunResult>): RunResult => ({
    bot, game, start: "s", future: "f", ending: "comeback", result: 50, life: 50, startScore: 47, keystones: [], keystoneBranches: [], projects: 6,
    vector: [0.5], vector2034: [0.5], measures: [[5]], edgeYoung: 18, youngRatio: { min: 0.9, max: 1.1 }, tips: 2, risen: [], electionsLost: 0, elections: 5,
    recovered: null, lowestChange: 0, lowestRose: false, chapters: [], strongWins: 0, ...x,
  });
  const groups = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: { en: id.toUpperCase(), cy: id } }));

  it("pass when the biggest group alone loses, every group can be lifted, and trouble is spread", () => {
    const runs = [1, 2, 3].flatMap((g) => [
      run("skilled", g, { result: 70 }),
      ...groups.slice(0, 4).map((x, i) => run(`branch-${i}`, g, { lowestGroup: groups[(g + i) % 5]!.id })),
    ]);
    const groupRuns = [1, 2, 3].flatMap((g) => [
      run("group-first", g, { result: 55, ending: g === 3 ? "comeback" : "two-countries" }),
      ...groups.map((x) => run(groupRescueId(x.id), g, { groupLows: { [x.id]: 2 } })),
    ]);
    const rows = groupRows(runs, groupRuns, { groups, firstGroup: "e" });
    expect(rows.map((r) => r.claim)).toEqual(["E first does not win", "Every group has a lever", "Trouble is shared"]);
    expect(rows.map((r) => r.pass)).toEqual([true, true, true]);
  });

  it("fail when the biggest group wins well, one group has no lever, or trouble sits in two groups", () => {
    const runs = [1, 2].flatMap((g) => [run("skilled", g, { result: 60 }), run("branch-x", g, { lowestGroup: g === 1 ? "a" : "b" })]);
    const groupRuns = [1, 2].flatMap((g) => [
      run("group-first", g, { result: 55, strongWins: 1, ending: "two-countries" }),
      ...groups.map((x) => run(groupRescueId(x.id), g, { groupLows: { [x.id]: x.id === "c" ? 0.5 : 2 } })),
    ]);
    expect(groupRows(runs, groupRuns, { groups, firstGroup: "e" }).map((r) => r.pass)).toEqual([false, false, false]);
  });

  it("size the tipping and endings marks to the board, and judge the pauses of a median Skilled game", () => {
    expect([4, 5, 6, 10, 22].map(tipsMark)).toEqual([1, 2, 2, 3, 6]);
    expect([4, 5, 6, 10, 22].map(endingsMark)).toEqual([6, 6, 8, 8, 8]);
    const keepUp = (pauses: number) => balanceTable([run("skilled", 1, { pauses }), run("autopilot", 1, {})], { councils: 22 }).find((r) => r.claim === "The player can keep up")!;
    expect(keepUp(PAUSES_MAX).pass).toBe(true);
    expect(keepUp(PAUSES_MAX + 1).pass).toBe(false);
    const rows = balanceTable([run("skilled", 1, {})], { councils: 22 });
    expect(rows.find((r) => r.claim.startsWith("Tipping points"))!.mark).toBe(">= 6; <= 0.5");
    expect(rows.find((r) => r.claim === "The player can keep up")).toBeUndefined();
  });
});
