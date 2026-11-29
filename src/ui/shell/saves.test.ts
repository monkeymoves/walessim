// The title reads the first game's save without loading the game. Its copy of the prefix is pinned
// here; the board's saved game is read on the board's side (src/board/ui/saveKeys.test.ts).
import { describe, expect, it } from "vitest";
import { SAVE_PREFIX } from "../../engine/api";
import { hasSavedGame, STORAGE_PREFIX } from "./saves";

describe("the title's view of the first game's save", () => {
  const store = (entries: Record<string, string>) => (k: string) => entries[k] ?? null;

  it("uses the first game's prefix", () => {
    expect(STORAGE_PREFIX).toBe(SAVE_PREFIX);
  });

  it("sees the first game's save", () => {
    expect(hasSavedGame(store({}))).toBe(false);
    expect(hasSavedGame(store({ [`${STORAGE_PREFIX}save`]: "x" }))).toBe(true);
  });
});
