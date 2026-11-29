// Fun round: Life in the region left the top strip (it decides nothing and crowded the strip); the
// end screen still gives it, named by the strip's old key, and Left for 2050 leads with the gap to
// doing nothing from the first build on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (...p: string[]) => readFileSync(join(__dirname, ...p), "utf8");
const strip = read("TopStrip.tsx");
const verdict = read("end", "Verdict.tsx");

describe("Life in the region", () => {
  it("is gone from the top strip", () => {
    expect(strip).not.toMatch(/boardui\.strip\.life\b|bw-score-life/);
  });

  it("is still on the end screen, by the same name", () => {
    expect(verdict).toMatch(/t\("boardend\.verdict\.life",\s*\{\s*name:\s*t\("boardui\.strip\.life"\)/);
  });

  it("leaves Left for 2050 leading with the gap to doing nothing", () => {
    expect(strip).toMatch(/leadsWithGap\(/);
    expect(strip).toMatch(/boardclock\.head\.against/);
  });
});
