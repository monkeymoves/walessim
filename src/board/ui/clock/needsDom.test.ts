// Every kind of needs-you target is marked by some screen (needsDom.ts): a target kind whose
// `data-needs` value no component writes would hold the clock with no outline on screen.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { clipToScrollers, needsSelector } from "./needsDom";
import type { NeedsTarget } from "./waiting";

const UI = join(__dirname, "..");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : f.endsWith(".tsx") ? [p] : [];
});
const markup = files(UI).map((f) => readFileSync(f, "utf8")).join("\n");

const TARGETS: NeedsTarget[] = [
  { kind: "answers", of: "event" }, { kind: "answers", of: "deal" }, { kind: "answers", of: "visit" },
  { kind: "visit" }, { kind: "carryOn" }, { kind: "close", what: "build" }, { kind: "play" }, { kind: "next" },
];

describe("needs-you targets", () => {
  it("each kind's mark is written by a screen", () => {
    for (const t of TARGETS) {
      const value = /data-needs(?:-close)?="([^"]*)"/.exec(needsSelector(t))![1]!;
      const written = t.kind === "close" ? /data-needs-close=/.test(markup) : markup.includes(`data-needs="${value}"`);
      expect(written, `${JSON.stringify(t)} -> ${needsSelector(t)}`).toBe(true);
    }
  });
  it("tells the three groups of answers apart", () => {
    const sel = new Set(TARGETS.filter((t) => t.kind === "answers").map(needsSelector));
    expect(sel.size).toBe(3);
  });
});

describe("the ring keeps to what a scrolling sheet shows", () => {
  const sheet = { left: 100, top: 100, right: 500, bottom: 400 };

  it("leaves a box in view as it is, and cuts one half scrolled away to the part in view", () => {
    expect(clipToScrollers({ left: 120, top: 150, right: 300, bottom: 200 }, [sheet])).toEqual({ left: 120, top: 150, right: 300, bottom: 200 });
    expect(clipToScrollers({ left: 120, top: 350, right: 300, bottom: 480 }, [sheet])).toEqual({ left: 120, top: 350, right: 300, bottom: 400 });
    expect(clipToScrollers({ left: 120, top: 40, right: 300, bottom: 160 }, [sheet])).toEqual({ left: 120, top: 100, right: 300, bottom: 160 });
  });

  it("keeps a line at the sheet's edge for a target scrolled wholly away, and clips by every scroller", () => {
    expect(clipToScrollers({ left: 120, top: 500, right: 300, bottom: 560 }, [sheet])).toEqual({ left: 120, top: 400, right: 300, bottom: 400 });
    expect(clipToScrollers({ left: 0, top: 0, right: 900, bottom: 900 }, [sheet, { left: 200, top: 0, right: 900, bottom: 300 }])).toEqual({ left: 200, top: 100, right: 500, bottom: 300 });
  });
});
