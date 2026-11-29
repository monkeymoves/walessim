// Every kind of needs-you target is marked by some screen (needsDom.ts): a target kind whose
// `data-needs` value no component writes would hold the clock with no outline on screen.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { clipToScrollers, needsSelector, scrollerBoxes } from "./needsDom";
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
  it("names the target in the chip only once its card is drawn (check to 2034, blocker 2)", () => {
    const src = readFileSync(join(__dirname, "NeedsYou.tsx"), "utf8");
    const chip = src.slice(src.indexOf("export function NeedsChip"));
    expect(chip).toMatch(/<Show when=\{props\.needs\.shown\(\)\}>/);
    // shown only once the frame loop finds the element (findTarget), never from the clock alone
    expect(src).toMatch(/if \(r && born === null\) \{[^}]*setFoundFor\(name\)/);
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

  it("clips only by scrolling ancestors that have more to show now", () => {
    const el = (more: boolean, top: number) => ({ scrollHeight: more ? 900 : 300, clientHeight: 300, scrollWidth: 100, clientWidth: 100, getBoundingClientRect: () => ({ left: 0, top, right: 100, bottom: top + 300 }) }) as unknown as HTMLElement;
    expect(scrollerBoxes([el(false, 0), el(true, 50)])).toEqual([{ left: 0, top: 50, right: 100, bottom: 350 }]);
  });

  it("keeps a line at the sheet's edge for a target scrolled wholly away, and clips by every scroller", () => {
    expect(clipToScrollers({ left: 120, top: 500, right: 300, bottom: 560 }, [sheet])).toEqual({ left: 120, top: 400, right: 300, bottom: 400 });
    expect(clipToScrollers({ left: 0, top: 0, right: 900, bottom: 900 }, [sheet, { left: 200, top: 0, right: 900, bottom: 300 }])).toEqual({ left: 200, top: 100, right: 500, bottom: 300 });
  });
});
