/**
 * Every law on every board says what it does to the measures, in English and Welsh, with its gains
 * before its costs, and no effect goes unspoken (Luke's note 10).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { setLang } from "../../i18n";
import type { BoardModel } from "../engine/api";
import { acceptBoardModel } from "../model";
import { lawDoes, unspokenEffects } from "./lawDoes";
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const DASH = new RegExp("[\\u2013\\u2014]");
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));

describe.each(BOARDS)("what each law does on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  afterAll(() => setLang("en"));

  it("has words for every effect of every law", () => {
    for (const law of model.laws) expect(unspokenEffects(model, law), law.id).toEqual([]);
  });

  it("gives at least one gain for every law, gains before costs, in both languages", () => {
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      for (const law of model.laws) {
        const lines = lawDoes(model, law);
        expect(lines.some((l) => !l.down), `${law.id} ${lang}`).toBe(true);
        const firstCost = lines.findIndex((l) => l.down);
        expect(firstCost === -1 || lines.slice(firstCost).every((l) => l.down), law.id).toBe(true);
        for (const l of lines) {
          expect(l.text, `${law.id} ${lang}`).not.toMatch(/boardui\.|\{|undefined|NaN/);
          expect(DASH.test(l.text), l.text).toBe(false);
        }
      }
    }
  });
});
