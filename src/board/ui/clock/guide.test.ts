// The guide shows one short note at a time, and a doing note only when what it talks about is on
// screen (playtest 8, should fix 4; the first-impressions round).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDE_ANCHOR, GUIDE_DONE, GUIDE_NOTES, guideAfter, guideGotIt, guideNote, type GuideCtx } from "./guide";

const bools = [false, true];
function* every(): Generator<GuideCtx> {
  for (const selected of bools) for (const buildOpen of bools) for (const otherOpen of bools) for (const built of bools) yield { selected, buildOpen, otherOpen, built };
}
const none: GuideCtx = { selected: false, buildOpen: false, otherOpen: false, built: false };
const READ = GUIDE_NOTES.filter((n) => GUIDE_ANCHOR[n]);

describe("the guide", () => {
  it("opens on what you are trying to do, then what the two scores mean, before the map", () => {
    expect(GUIDE_NOTES.slice(0, 3)).toEqual(["goal", "life", "map"]);
    expect(guideNote(0, none)?.note).toBe("goal");
    expect(guideNote(guideGotIt(0), none)?.note).toBe("life");
    expect(guideNote(guideGotIt(1), none)?.note).toBe("map");
  });

  it("never talks about a council's bars with no council open, nor about the build menu when it is shut", () => {
    for (let n = 0; n < GUIDE_NOTES.length; n++) {
      for (const c of every()) {
        const shown = guideNote(n, c)?.note;
        if (shown === "council") expect(c.selected && !c.buildOpen, JSON.stringify(c)).toBe(true);
        if (shown === "build") expect(c.buildOpen).toBe(true);
        if (shown === "map") expect(c.selected || c.buildOpen).toBe(false);
      }
    }
  });

  it("stays out of the way of anything else open, and shows no doing note once the player has built", () => {
    for (let n = 0; n < GUIDE_NOTES.length; n++) {
      for (const c of every()) {
        const shown = guideNote(n, c);
        if (c.otherOpen) expect(shown).toBeNull();
        if (c.built && shown) expect(READ).toContain(shown.note);
      }
    }
  });

  it("keeps the read notes until Got it, whatever the player does first", () => {
    for (const n of [0, 1]) for (const c of every()) expect(guideAfter(n, c)).toBe(n);
    // a player who opened a council first still reads the goal, then meets the council note
    const open = { ...none, selected: true };
    expect(guideNote(0, open)?.note).toBe("goal");
    expect(guideAfter(guideGotIt(1), open)).toBe(GUIDE_NOTES.indexOf("council"));
  });

  it("skips past doing notes whose subject is not on screen after Got it (cold playtest, business g1-05)", () => {
    const next = guideGotIt(GUIDE_NOTES.indexOf("map"));
    // with no council open the council note does not show its words about bars
    expect(guideNote(next, none)).toBeNull();
    expect(guideNote(next, { ...none, selected: true })?.note).toBe("council");
  });

  it("moves on when the player does what it asks, and ends once they build", () => {
    const map = GUIDE_NOTES.indexOf("map"), council = GUIDE_NOTES.indexOf("council"), build = GUIDE_NOTES.indexOf("build");
    expect(guideAfter(map, { ...none, selected: true })).toBe(council);
    expect(guideAfter(map, { ...none, selected: true, buildOpen: true })).toBe(build);
    expect(guideAfter(council, { ...none, selected: true, buildOpen: true, built: true })).toBe(GUIDE_DONE);
    expect(guideAfter(GUIDE_DONE, { ...none, selected: true, buildOpen: true })).toBe(GUIDE_DONE);
    expect(guideGotIt(GUIDE_NOTES.length - 1)).toBe(GUIDE_DONE);
  });
});

describe("the guide's words", () => {
  const root = join(__dirname, "..", "..", "..", "..");
  const load = (lang: string, file: string) => JSON.parse(readFileSync(join(root, "model", "i18n", lang, `${file}.json`), "utf8")) as Record<string, string>;
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

  // each hint is under 18 words in both languages, so it is read at a glance (first-impressions round)
  for (const lang of ["en", "cy"]) {
    it(`keeps every note and the clock's lesson under 18 words in ${lang}`, () => {
      const d = load(lang, "boardclock");
      for (const k of [...GUIDE_NOTES.map((n) => `guide.${n}`), "lesson.text"]) {
        expect(d[k], k).toBeTypeOf("string");
        expect(words(d[k]!), `${lang} ${k}: ${d[k]}`).toBeLessThan(18);
      }
    });

    it(`names the two scores by the words on the top strip in ${lang}`, () => {
      const ui = load(lang, "boardui"), d = load(lang, "boardclock");
      expect(d["guide.goal"]).toContain(ui["strip.left2050"]);
      expect(d["guide.life"]).toContain(ui["strip.life"]);
      expect(d["guide.life"]).toContain(ui["strip.left2050"]);
    });
  }
});
