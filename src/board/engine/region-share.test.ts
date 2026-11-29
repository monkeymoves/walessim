/**
 * Luke's note 14 (rule S5): on All Wales a build's lift is felt, at the board's share, in every
 * other council of its part of Wales; events, visits and laws are not; the regional boards keep
 * council by council. The preview of a build says the same as what lands.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { effectTargets } from "./effects";
import { groupMates } from "./map-groups";
import { newBoard, options, preview } from "./api";
import { optParam } from "./rules";
import type { BoardModel, Effect } from "./types";
import { RULE_IDS } from "./types";
import { BOARD_IDS } from "../boardIds";

const lift: Effect = { kind: "measure", measure: "health", points: 1 };

describe.each(BOARD_IDS)("a part of Wales shares, on %s", (board) => {
  let model: BoardModel;
  beforeAll(() => {
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  });

  it("reaches the rest of a build's part of Wales at the share, on All Wales only, and only for a build", () => {
    const share = optParam(model, RULE_IDS.regionShare, "share") ?? 0;
    expect(share > 0).toBe(board === "wales");
    const s = newBoard(model, 3, model.starts[0]!.id);
    for (const code of model.game.councils) {
      const build = effectTargets(model, s, lift, { councils: [code], project: true });
      const event = effectTargets(model, s, lift, { councils: [code] });
      expect(event.map((t) => t.council)).toEqual([code]);
      const mates = share > 0 ? groupMates(model, [code]) : [];
      expect(build.map((t) => t.council).sort()).toEqual([code, ...mates].sort());
      for (const t of build.filter((x) => x.council !== code)) {
        expect(t.share).toBe(share);
        expect(t.rule).toBe(RULE_IDS.regionShare);
      }
      // a risk is never shared: protection stays where it is built
      expect(effectTargets(model, s, { kind: "risk", risk: "flood", steps: -1 }, { councils: [code], project: true }).map((t) => t.council)).toEqual([code]);
    }
  });

  it("previews a build's shared lift in its part of Wales", () => {
    const s = newBoard(model, 5, model.starts[0]!.id);
    const build = options(model, s).find((o) => o.allowed && o.action.kind === "build" && "site" in o.action && o.action.site.council);
    if (!build) return;
    const p = preview(model, s, build.action);
    const shared = p.changes.filter((c) => c.rule === RULE_IDS.regionShare);
    expect(shared.length > 0).toBe(board === "wales");
  });
});
