// The board's save keys have one home (saveKeys.ts) that the title reads without loading the board.
// Its prefix is a copy of game.yaml's `save_key`, so it is pinned here to every built model.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boardPrefix, endedKey, PICKED_KEY, runKey, SAVE_PREFIX, savedBoard } from "./saveKeys";

const root = join(__dirname, "..", "..", "..");
const boards = JSON.parse(readFileSync(join(root, "public", "boards.json"), "utf8")) as { boards: { id: string; file: string }[] };

describe("the board's save keys", () => {
  it("match each built board's own prefix", () => {
    expect(boards.boards.length).toBeGreaterThan(0);
    for (const b of boards.boards) {
      const game = (JSON.parse(readFileSync(join(root, "public", b.file), "utf8")) as { game: { save_key: string; board: string } }).game;
      expect(game.save_key.startsWith(SAVE_PREFIX), b.id).toBe(true);
      expect(boardPrefix(b.id), b.id).toBe(game.save_key);
    }
  });

  it("name a game and its end apart under one prefix", () => {
    expect(runKey(boardPrefix("wales"))).toBe("etifeddiaeth.board.v2.wales.run");
    expect(endedKey(boardPrefix("wales"))).not.toBe(runKey(boardPrefix("wales")));
  });

  const store = (entries: Record<string, string>) => (k: string) => entries[k] ?? null;
  const run = (board: string) => runKey(boardPrefix(board));

  it("name the board the board page opens on to the title, only when it holds a game in play", () => {
    expect(savedBoard(store({}))).toBeNull();
    expect(savedBoard(store({ [PICKED_KEY]: "wales" }))).toBeNull();
    expect(savedBoard(store({ [PICKED_KEY]: "wales", [run("wales")]: "b3.x" }))).toBe("wales");
    // a game on another board is not the one the board page would carry on
    expect(savedBoard(store({ [PICKED_KEY]: "wales", [run("southeast")]: "b3.x" }))).toBeNull();
    // a game that has reached 2050 is not carried on
    expect(savedBoard(store({ [PICKED_KEY]: "wales", [run("wales")]: "b3.x", [endedKey(boardPrefix("wales"))]: "1" }))).toBeNull();
  });
});
