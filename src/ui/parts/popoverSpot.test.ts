import { describe, expect, it } from "vitest";
import { POPOVER_MARGIN as M, popoverSpot } from "./popoverSpot";

// Openers all over windows of many sizes, cards of many sizes: the card always lands inside.
const views = [{ width: 1280, height: 800 }, { width: 1920, height: 1080 }, { width: 375, height: 812 }, { width: 800, height: 300 }];
const sizes = [{ width: 340, height: 180 }, { width: 340, height: 420 }, { width: 359, height: 900 }];

describe("popoverSpot", () => {
  for (const view of views) {
    for (const size of sizes) {
      it(`keeps a ${size.width}x${size.height} card inside a ${view.width}x${view.height} window`, () => {
        const w = Math.min(size.width, view.width - 2 * M);
        for (let x = 0; x <= view.width - 40; x += 37) {
          for (let y = 0; y <= view.height - 26; y += 29) {
            const s = popoverSpot({ left: x, top: y, width: 40, height: 26 }, { width: w, height: size.height }, view);
            const h = Math.min(size.height, s.maxHeight);
            expect(s.left).toBeGreaterThanOrEqual(M);
            expect(s.left + w).toBeLessThanOrEqual(view.width - M);
            expect(s.top).toBeGreaterThanOrEqual(M);
            expect(s.top + h).toBeLessThanOrEqual(view.height - M);
          }
        }
      });
    }
  }

  it("hangs above its opener when there is room, else below, lined up with its left edge", () => {
    const view = { width: 1280, height: 800 };
    const card = { width: 340, height: 200 };
    expect(popoverSpot({ left: 300, top: 500, width: 80, height: 26 }, card, view)).toEqual({ left: 300, top: 500 - M - 200, maxHeight: 800 - 2 * M });
    expect(popoverSpot({ left: 300, top: 100, width: 80, height: 26 }, card, view).top).toBe(100 + 26 + M);
  });

  it("slides left rather than off the window's right edge", () => {
    expect(popoverSpot({ left: 1200, top: 500, width: 60, height: 26 }, { width: 340, height: 200 }, { width: 1280, height: 800 }).left).toBe(1280 - 340 - M);
  });
});
