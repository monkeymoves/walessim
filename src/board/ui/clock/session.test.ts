/**
 * The purse card may stop time again once the coins have been spent below the idle share (the hour
 * recheck, blocker 3), on every built board.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { acceptBoardModel } from "../../model";
import { IDLE_SHARE } from "../nextWords";
import { ruleParamOf } from "../rules";
import { purseRearms } from "./session";
import { BOARD_IDS } from "../../boardIds";

const root = join(__dirname, "..", "..", "..", "..");
const BOARDS = BOARD_IDS.map((b) => join(root, "public", `board-model.${b}.json`)).filter(existsSync);

describe.each(BOARDS)("the purse card's re-arm, %s", (path) => {
  const model = acceptBoardModel(JSON.parse(readFileSync(path, "utf8")));
  const purse = ruleParamOf(model, "B1", "purse_max", 0);

  it("re-arms below the idle share and never while the coins sit idle", () => {
    expect(purse).toBeGreaterThan(0);
    for (let coins = 0; coins <= purse; coins++) expect(purseRearms(model, coins), String(coins)).toBe(coins < purse * IDLE_SHARE);
    expect(purseRearms(model, 0)).toBe(true);
    expect(purseRearms(model, purse)).toBe(false);
  });
});
