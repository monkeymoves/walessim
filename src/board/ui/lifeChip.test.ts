// Luke's note 1: "is the player 46?". The top strip's second score is named for the region, says it
// is an average so far, and its tip names Left for 2050 by the strip's own label (a slot, so a
// rename reaches both) and no longer says elections judge you on it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..", "..");
const load = (lang: string) => JSON.parse(readFileSync(join(root, "model", "i18n", lang, "boardui.json"), "utf8")) as Record<string, string>;
const source = readFileSync(join(__dirname, "TopStrip.tsx"), "utf8");

describe("the life chip in the top strip", () => {
  for (const [lang, region, election, yours] of [["en", /region/i, /election/i, /your years/i], ["cy", /rhanbarth/i, /etholiad/i, /eich (cyfnod|blynyddoedd)/i]] as const) {
    it(`names the region, not the player, in ${lang}`, () => {
      const d = load(lang);
      expect(d["strip.life"]).toMatch(region);
      expect(d["strip.life"]).not.toMatch(yours);
      expect(d["strip.lifeTip"]).toMatch(region);
      expect(d["strip.lifeTip"]).not.toMatch(election);
      // Left for 2050 named twice through the slot: why the two differ, and which decides
      expect(d["strip.lifeTip"]!.match(/\{left\}/g)?.length).toBe(2);
    });
  }

  it("fills the tip's slot with the Left for 2050 label", () => {
    expect(source).toMatch(/t\("boardui\.strip\.lifeTip",\s*\{\s*left:\s*t\("boardui\.strip\.left2050"\)\s*\}\)/);
  });
});
