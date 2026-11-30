import { describe, expect, it } from "vitest";
import { assembleBoardModel, boardIds } from "./assemble";
import { boardIndex } from "./board-index";
import { readBoardInputs } from "./read-inputs";

describe("public/boards.json, the picker's list", () => {
  const inputs = readBoardInputs();
  const ids = boardIds(inputs);
  const models = ids.map((board) => assembleBoardModel({ ...inputs, board }).model);
  const index = boardIndex(models);

  it("lists every board game.yaml names, in its order, each with its file and the two lines about it", () => {
    expect(index.boards.map((b) => b.id)).toEqual(ids);
    for (const b of index.boards) {
      expect(b.file).toBe(`board-model.${b.id}.json`);
      expect(b.about?.en, b.id).toMatch(/\.$/);
      expect(b.about?.cy, b.id).toBeTruthy();
      expect(b.about!.en.split(/(?<=\.) /).length, b.id).toBeLessThanOrEqual(2);
    }
  });

  it("carries offered: false from a board.yaml, and leaves it out when the board does not say", () => {
    const first = models[0]!;
    const held = boardIndex([{ ...first, game: { ...first.game, offered: false } }]);
    expect(held.boards[0]!.offered).toBe(false);
    expect(index.boards.every((b) => b.offered === undefined)).toBe(true);
  });

  it("carries each board's parts of Wales with their councils, whichever board is the default (the rule book reads them)", () => {
    for (const [i, b] of index.boards.entries()) {
      const g = models[i]!.game;
      expect(b.map_groups?.map((x) => x.id) ?? [], b.id).toEqual(g.map_groups.map((x) => x.id));
      for (const x of b.map_groups ?? []) expect(x.councils, `${b.id} ${x.id}`).toEqual(g.areas[x.id]);
    }
    expect(index.boards.some((b) => (b.map_groups?.length ?? 0) > 0)).toBe(true);
  });
});
