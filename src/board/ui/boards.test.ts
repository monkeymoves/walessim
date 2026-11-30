/** The picker's list (./boards.ts): which boards are offered, which it opens on, and which hold a saved game. */
import { describe, expect, it } from "vitest";
import type { BoardIndex } from "../model";
import { boardFixture, encodeRun, newBoard } from "../engine/api";
import { forgetGame, offeredBoards, openingBoard, savedGames, sharedPrefix, type BoardEntry } from "./boards";

const entry = (id: string, extra: Partial<BoardEntry> = {}): BoardEntry => ({ id, name: { en: id, cy: id }, councils: [], file: `board-model.${id}.json`, hash: "h", ...extra });
const index: BoardIndex = { boards: [entry("wales"), entry("southeast"), entry("north", { offered: false })] };

describe("the board picker's list", () => {
  it("offers every board built except one marked not offered, in order", () => {
    expect(offeredBoards(index).map((b) => b.id)).toEqual(["wales", "southeast"]);
    expect(offeredBoards(null)).toEqual([]);
  });

  it("opens on the board last played if it is still offered, else the first", () => {
    const offered = offeredBoards(index);
    expect(openingBoard(offered, "southeast")).toBe("southeast");
    expect(openingBoard(offered, "north")).toBe("wales");
    expect(openingBoard(offered, null)).toBe("wales");
    expect(openingBoard([], null)).toBeNull();
  });

  it("finds the prefix every board saves under, and the games saved, each with its number and step", () => {
    const prefix = sharedPrefix("etifeddiaeth.board.v2.southeast.", "southeast");
    expect(prefix).toBe("etifeddiaeth.board.v2.");
    const model = boardFixture();
    const code = encodeRun(newBoard(model, 4821, model.starts[0]!.id));
    const store = new Map([
      ["etifeddiaeth.board.v2.southeast.run", code], ["etifeddiaeth.board.v2.southeast.ended", "1"],
      ["etifeddiaeth.board.v2.wales.run", "b2.old"], ["etifeddiaeth.board.v2.wales.prefs", "{}"],
    ]);
    const games = savedGames(offeredBoards(index), prefix, (k) => store.get(k) ?? null);
    expect(games.map((g) => [g.board.id, g.gameNumber, g.step, g.ended])).toEqual([["wales", null, null, false], ["southeast", 4821, 0, true]]);
  });

  it("deletes one board's game, its run and its ended mark, and nothing else", () => {
    const store = new Map([
      ["p.southeast.run", "x"], ["p.southeast.ended", "1"], ["p.southeast.prefs", "{}"], ["p.southeast.guide", "done"], ["p.wales.run", "y"],
    ]);
    forgetGame("p.", "southeast", (k) => store.delete(k));
    expect([...store.keys()].sort()).toEqual(["p.southeast.guide", "p.southeast.prefs", "p.wales.run"]);
  });
});
