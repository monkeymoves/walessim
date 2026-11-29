// The payoff when a build starts working (hour round): the ticker line and the map mark say what
// it means for backing there, agreeing with the engine's line (rule P4) over whole bot games, and
// the mark ripples once, still under reduced motion.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { setLang } from "../../i18n";
import type { BoardModel } from "../engine/api";
import { acceptBoardModel } from "../model";
import { payoffWords } from "./payoff";
import { statesForTest } from "./testStates";
import { nameIdsFrom } from "./words";

const here = (...p: string[]) => readFileSync(join(__dirname, ...p), "utf8");
const realPath = join(__dirname, "..", "..", "..", "public", "board-model.wales.json");

describe.skipIf(!existsSync(realPath))("what a working build did for backing", () => {
  setLang("en");
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath, "utf8")));
  nameIdsFrom(model);
  const states = [...statesForTest(model, 2026), ...statesForTest(model, 4759)];

  it("says backs you exactly when the council is at the line, with the list's figure", () => {
    let seen = 0;
    for (const s of states) for (const p of s.projects.filter((x) => x.status === "working" && x.site.council)) {
      const b = s.councils[p.site.council!]!.backing;
      const words = payoffWords(model, s, p.site.council);
      expect(words).toContain(String(Math.floor(b * 10) / 10));
      expect(/backs you/.test(words)).toBe(b >= 5);
      expect(/short of backing you/.test(words)).toBe(b < 5);
      expect(words.split(/\s+/).length).toBeLessThanOrEqual(18);
      expect(words).not.toMatch(/[\u2013\u2014]|\{/);
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
  });

  it("says nothing for no council", () => {
    expect(payoffWords(model, states[0], null)).toBe("");
  });
});

describe("the payoff on screen", () => {
  it("is on the ticker's working line and the map's finished mark", () => {
    expect(here("Ticker.tsx")).toMatch(/payoffWords\(model, game\.state\(\), l\.council\)/);
    expect(here("Ticker.tsx")).toMatch(/payoff: payoff\(l\)/);
    expect(here("MapMarks.tsx")).toMatch(/w\.kind === "finished"}><circle[^>]*bw-payoff-ring/);
  });

  it("moves once, and not at all under reduced motion", () => {
    const motion = here("styles", "motion.css");
    expect(motion).toMatch(/\.bw-payoff-ring \{ animation: bw-payoff-ring [\d.]+s ease-out 1 both/);
    const reduced = motion.slice(motion.indexOf("prefers-reduced-motion"));
    for (const sel of [".bw-payoff-ring", ".bw-ticker-line.payoff", ".bw-news.payoff"]) expect(reduced).toContain(sel);
  });
});
