/**
 * The election card never says "passed over, with nothing built in or near it" of a council with a
 * build within rule P3's reach under way at the count (final check after the clear round, item 1b).
 * Every council of All Wales, with a build placed in it, in its part of Wales (P3 by group, Luke's
 * note 12), and far from it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BoardState, CouncilCode, ProjectState } from "../engine/api";
import { newBoard, passedOverByGroup, reachesForP3 } from "../engine/api";
import { acceptBoardModel } from "../model";
import { t } from "./lang";
import { lostLine, underWayNear } from "./lostWords";
import { councilName } from "./words";

const walesPath = join(__dirname, "..", "..", "..", "public", "board-model.wales.json");
const wales = existsSync(walesPath) ? acceptBoardModel(JSON.parse(readFileSync(walesPath, "utf8"))) : null;

describe.skipIf(!wales)("a council passed over with a build under way near it", () => {
  const m = wales!;
  const project = m.projects[0]!.id;
  const COUNT = 16;
  const withBuild = (at: CouncilCode, started: number, ready: number): BoardState => {
    const s = newBoard(m, 1, m.starts[0]!.id);
    const p = { id: `${project}@${at}`, project, site: { council: at }, level: 1, status: "building", startedStep: started, readyStep: ready, roots: 1, joined: false } as ProjectState;
    return { ...s, projects: [p] };
  };
  const linked = (a: CouncilCode, b: CouncilCode) => m.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  const groupOf = (c: CouncilCode) => m.game.map_groups.find((g) => m.game.areas[g.id]?.includes(c))?.id;

  it("says the build is under way, within reach (in or next to it, or in its part of Wales), never nothing built", () => {
    expect(passedOverByGroup(m)).toBe(true);
    for (const code of m.game.councils) {
      const passed = t("boardclock.lost.passedGroup", { council: councilName(m, code) });
      for (const at of m.game.councils) {
        const near = at === code || linked(code, at) || groupOf(at) === groupOf(code);
        expect(reachesForP3(m, { site: { council: at } }, code), `${at} reaches ${code}`).toBe(near);
        const s = withBuild(at, COUNT - 2, COUNT + 4);
        expect(!!underWayNear(m, s, code, COUNT), `${at} near ${code}`).toBe(near);
        expect(lostLine(m, s, code, "passed", COUNT) === passed, `${code}, a build in ${at}`).toBe(!near);
      }
    }
  });

  it("keeps the plain line when the build started after the count or already worked by it", () => {
    const code = m.game.councils[0]!;
    expect(underWayNear(m, withBuild(code, COUNT + 1, COUNT + 6), code, COUNT)).toBeNull();
    expect(underWayNear(m, withBuild(code, COUNT - 8, COUNT - 1), code, COUNT)).toBeNull();
    expect(lostLine(m, withBuild(code, COUNT - 2, COUNT + 4), code, "expect", COUNT)).toBe(t("boardclock.lost.expect", { council: councilName(m, code) }));
  });
});
