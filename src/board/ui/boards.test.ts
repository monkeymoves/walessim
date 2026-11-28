/** The picker's list (./boards.ts): which boards are offered, which it opens on, and which hold a saved game. */
import { describe, expect, it } from "vitest";
import type { BoardIndex } from "../model";
import { boardsWithSaves, offeredBoards, openingBoard, sharedPrefix, type BoardEntry } from "./boards";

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

  it("finds the prefix every board saves under, and the boards with a saved game", () => {
    const prefix = sharedPrefix("etifeddiaeth.board.v2.southeast.", "southeast");
    expect(prefix).toBe("etifeddiaeth.board.v2.");
    const saved = new Map([["etifeddiaeth.board.v2.southeast.run", "b3.x"], ["etifeddiaeth.board.v2.wales.prefs", "{}"]]);
    expect([...boardsWithSaves(offeredBoards(index), prefix, (k) => saved.get(k) ?? null)]).toEqual(["southeast"]);
  });
});
