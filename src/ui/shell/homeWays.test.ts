// The title's ways in, for every kind of visitor: one stamp, the board first on a big screen, never
// the retired four-year turns game (ADR 0017), no game on a phone, and every word in English and Welsh.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { homeWays, type Visitor } from "./homeWays";

const root = join(__dirname, "..", "..", "..");
const shell = (lang: string) => JSON.parse(readFileSync(join(root, "model", "i18n", lang, "shell.json"), "utf8")) as Record<string, unknown>;

const visitors: Visitor[] = [];
for (const narrow of [false, true]) for (const boardSaved of [false, true]) visitors.push({ narrow, boardSaved });

describe("the title's ways in", () => {
  for (const v of visitors) {
    const ways = homeWays(v);
    const name = JSON.stringify(v);
    it(`has exactly one stamp: ${name}`, () => {
      expect(ways.filter((w) => w.main)).toHaveLength(1);
    });
    it(`says Carry on only for a saved game: ${name}`, () => {
      const carry = ways.filter((w) => /Resume$/.test(w.label)).map((w) => w.id).sort();
      const saved = v.narrow || !v.boardSaved ? [] : ["bwrdd"];
      expect(carry).toEqual(saved);
    });
    it(`always offers the atlas and the rule book: ${name}`, () => {
      expect(ways.map((w) => w.id)).toEqual(expect.arrayContaining(["heddiw", "llyfr"]));
    });
    if (v.narrow) {
      it(`offers no game on a phone, and leads with the atlas: ${name}`, () => {
        expect(ways.map((w) => w.id)).toEqual(["heddiw", "llyfr"]);
        expect(ways[0]!.main).toBe(true);
      });
    } else {
      it(`leads with the board, and never offers the four-year turns game: ${name}`, () => {
        expect(ways.map((w) => w.id)).toEqual(["bwrdd", "heddiw", "llyfr"]);
        expect(ways[0]!.main).toBe(true);
      });
    }
  }

  it("has every word it uses in English and Welsh, plus the phone line and the saved note", () => {
    const keys = new Set(visitors.flatMap((v) => homeWays(v).flatMap((w) => [w.label, w.note])));
    keys.add("shell.title.phone");
    keys.add("shell.title.savedNote");
    for (const lang of ["en", "cy"]) {
      const d = shell(lang);
      const missing = [...keys].filter((k) => typeof d[k.replace(/^shell\./, "")] !== "string");
      expect(missing, lang).toEqual([]);
    }
  });

  it("never uses an em or en dash in the shell's words", () => {
    for (const lang of ["en", "cy"]) {
      const bad = Object.entries(shell(lang)).filter(([, v]) => typeof v === "string" && /[\u2013\u2014]/.test(v));
      expect(bad, lang).toEqual([]);
    }
  });
});
