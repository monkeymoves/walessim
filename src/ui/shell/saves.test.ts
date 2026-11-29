// The first game's save key keeps the engine's prefix (saves.ts holds a copy).
import { describe, expect, it } from "vitest";
import { SAVE_PREFIX } from "../../engine/api";
import { SAVE_KEY, STORAGE_PREFIX } from "./saves";

describe("the first game's save key", () => {
  it("uses the first game's prefix", () => {
    expect(STORAGE_PREFIX).toBe(SAVE_PREFIX);
    expect(SAVE_KEY).toBe(`${SAVE_PREFIX}save`);
  });
});
