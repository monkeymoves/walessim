/**
 * Click targets that hold still and words that never contradict (check to 2034, blockers 4 and 5),
 * on the real All Wales model: the league keeps its order while time runs; a click inside the
 * group in view never moves the map; Flintshire has the coast; "needs 0.1 more" never shows.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { acceptBoardModel } from "../model";
import { groupsOf } from "./groups";
import { frameFor, leagueOrder } from "./holdStill";
import { gapShown, targetKey } from "./targetWords";
import { backingShown } from "./words";

const walesPath = join(__dirname, "..", "..", "..", "public", "board-model.wales.json");
const wales = existsSync(walesPath) ? acceptBoardModel(JSON.parse(readFileSync(walesPath, "utf8"))) : null;

describe("the All Wales list holds its order while time runs", () => {
  const councils = ["a", "b", "c", "d"];
  it("keeps the last order however the means move while running, and re-sorts once stopped", () => {
    const first = leagueOrder(councils, (c) => councils.indexOf(c), false);
    expect(first).toEqual(["a", "b", "c", "d"]);
    for (let seed = 1; seed < 50; seed++) {
      const mean = (c: string) => ((councils.indexOf(c) + 1) * seed * 7919) % 13;
      expect(leagueOrder(councils, mean, true, first)).toBe(first);
      const sorted = leagueOrder(councils, mean, false, first);
      for (let i = 1; i < sorted.length; i++) expect(mean(sorted[i - 1]!)).toBeLessThanOrEqual(mean(sorted[i]!));
    }
  });
  it("sorts afresh when the list changes, even while running", () => {
    expect(leagueOrder(["d", "a"], (c) => (c === "a" ? 1 : 2), true, ["a", "b"])).toEqual(["a", "d"]);
  });
});

describe.skipIf(!wales)("the map holds still for a click inside the group in view", () => {
  const m = wales!;
  it("frames the group shown for every council in it, and that council's own group from Wales", () => {
    const groups = groupsOf(m);
    expect(groups.length).toBe(5);
    for (const g of groups) for (const code of g.councils) {
      expect(frameFor(m, code, g.councils)).toEqual(g.councils);
      expect(frameFor(m, code, null)).toEqual(g.councils);
      expect(frameFor(m, null, g.councils)).toEqual(g.councils);
    }
    expect(frameFor(m, null, null)).toEqual(m.game.councils);
  });
});

describe.skipIf(!wales)("Flintshire is on the coast", () => {
  it("has the coast feature, so wetlands are open on the Dee estuary", () => {
    expect(wales!.councils.find((c) => c.code === "W06000005")?.features).toContain("coast");
  });
});

describe("a council's target line never says needs 0.1 more once met or just under", () => {
  it("over backings from 0 to the line", () => {
    for (let i = 0; i < 5000; i += 3) {
      const b = i / 1000, gap = 5 - b;
      if (targetKey({ backing: b, gap }, 5) === "boardclock.targets.need") {
        expect(gapShown(gap)).toBeGreaterThanOrEqual(0.2);
        // the gap adds up with the backing shown beside it
        expect(backingShown(b) + gapShown(gap), `backing ${b}`).toBeGreaterThanOrEqual(5 - 1e-9);
      } else expect(targetKey({ backing: b, gap }, 5)).toBe("boardclock.targets.justUnder");
    }
    expect(gapShown(0)).toBe(0);
  });
});
