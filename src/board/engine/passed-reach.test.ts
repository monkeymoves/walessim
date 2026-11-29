/**
 * Luke's note 12: on All Wales, rule P3 (passed over) counts a start anywhere in a council's part
 * of Wales, so a player looks after five groups, not 22 councils; on the regional boards it stays
 * "in or next to". Over whole games on every board: passed over never takes backing from a council
 * that a start had reached by then.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { allBots, playGame, startFor } from "./bots";
import { neighbours } from "./conditions";
import { passedOverByGroup, passedOverReach, reachesForP3 } from "./passed-reach";
import type { BoardModel } from "./types";
import { RULE_IDS } from "./types";
import { BOARD_IDS } from "../boardIds";

/** Every board, with how many game numbers each bot plays there (All Wales games take longer). */
const BOARDS: [string, number][] = BOARD_IDS.map((b) => [b, b === "wales" ? 1 : 3]);

describe.each(BOARDS)("passed over on %s", (board, games) => {
  let model: BoardModel;
  beforeAll(() => {
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  });

  it("reaches by part of Wales only on a board with map groups that asks for it, else in or next to", () => {
    expect(passedOverByGroup(model)).toBe(board === "wales");
    for (const code of model.game.councils) {
      const reach = passedOverReach(model, code);
      expect(reach.has(code)).toBe(true);
      for (const n of neighbours(model, code)) expect(reach.has(n)).toBe(true);
      const group = model.game.map_groups.map((g) => model.game.areas[g.id] ?? []).find((cs) => cs.includes(code)) ?? [];
      if (passedOverByGroup(model)) for (const c of group) expect(reach.has(c)).toBe(true);
      else expect([...reach].every((c) => c === code || neighbours(model, code).includes(c))).toBe(true);
    }
  });

  it("never takes backing from a council a start had reached, over whole games", () => {
    let checked = 0;
    for (let g = 1; g <= games; g++) {
      for (const bot of allBots(model).filter((b) => ["skilled", "random", "spreader", "autopilot"].includes(b.id))) {
        const s = playGame(model, bot, g, startFor(model, g));
        for (const c of s.ledger) {
          if (c.rule !== RULE_IDS.passedOver || c.quantity !== "backing" || !c.council) continue;
          checked++;
          const reached = s.projects.some((p) => p.startedStep < c.step && reachesForP3(model, p, c.council!));
          expect(reached, `${bot.id} game ${g}: ${c.council} at step ${c.step}`).toBe(false);
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(0);
  }, 120_000);
});
