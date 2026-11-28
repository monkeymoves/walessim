// The T2 visit screen's words (Bethesda on All Wales): every choice of v1's own board reads whole on
// the board, in both languages, and a place's sourced lines are shown only when its words have them.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setLang } from "../../../i18n";
import type { V1PlaceBoard } from "../../engine/api";
import { FACT_LINES, placeFacts, threadNotes } from "./placeWords";

const v1Path = join(__dirname, "..", "..", "..", "..", "public", "model.json");
const v1 = existsSync(v1Path) ? (JSON.parse(readFileSync(v1Path, "utf8")) as { places: V1PlaceBoard[] }) : null;
const bethesda = v1?.places.find((p) => p.id === "bethesda");

afterEach(() => setLang("en"));

describe("the threads and tests visit", () => {
  it.skipIf(!bethesda)("says every note of v1's Bethesda choices in plain words, never an id", () => {
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      const all = bethesda!.options!.flatMap((o) => threadNotes(bethesda!, o));
      expect(all.length).toBeGreaterThan(0);
      for (const line of all) {
        expect(line).not.toMatch(/\{\w+\}|boardend\.|[a-z]+-[a-z]+-[a-z]+/);
      }
      // a choice that pairs names the other by its number
      const paired = bethesda!.options!.find((o) => o.pairs_with)!;
      const other = bethesda!.options!.find((o) => o.id === paired.pairs_with!.option)!;
      expect(threadNotes(bethesda!, paired).join(" ")).toContain(String(other.n));
    }
  });

  it("shows a place's sourced lines only when its words carry them", () => {
    expect(placeFacts("no-such-place")).toEqual([]);
    expect(FACT_LINES).not.toContain("honest");
  });
});
