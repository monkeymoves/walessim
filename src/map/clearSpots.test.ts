import { describe, expect, it } from "vitest";
import { clearSpots, type SpotAsk } from "./clearSpots";
import { overlaps, type Box } from "./declutter";
import { mulberry32 } from "../engine/rng";

/** A crowd of points round a town, as on a place map: most within a few tag widths of each other. */
function crowd(seed: number, n: number): SpotAsk[] {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: 300 + (r() - 0.5) * 160, y: 260 + (r() - 0.5) * 120, w: 24 + Math.floor(r() * 2) * 8, h: 24, dx: 14, dy: -18 }));
}

describe("clear spots", () => {
  it("keeps a mark where it asks to sit when nothing is there", () => {
    const [s] = clearSpots([{ x: 10, y: 10, w: 24, h: 24, dx: 14, dy: -18 }]);
    expect([s!.x, s!.y]).toEqual([24, -8]);
    expect(s!.box).toEqual([12, -20, 36, 4]);
  });

  it("never puts two marks on top of each other, nor on a name or another mark's point, over many crowds", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const asks = crowd(seed, 6 + (seed % 14));
      const names: Box[] = [[260, 240, 340, 256], [200, 300, 250, 314]];
      const spots = clearSpots(asks, names, { gap: 3, dot: 8, within: [0, 0, 640, 520] });
      for (let i = 0; i < spots.length; i++) {
        for (const n of names) expect(overlaps(spots[i]!.box, n), `seed ${seed}: mark ${i} on a name`).toBe(false);
        for (let j = 0; j < asks.length; j++) {
          if (j === i) continue;
          const p = asks[j]!;
          expect(overlaps(spots[i]!.box, [p.x - 4, p.y - 4, p.x + 4, p.y + 4]), `seed ${seed}: mark ${i} on point ${j}`).toBe(false);
          if (j > i) expect(overlaps(spots[i]!.box, spots[j]!.box), `seed ${seed}: marks ${i} and ${j}`).toBe(false);
        }
        // and stays near its own point, so its leader line is short
        expect(Math.hypot(spots[i]!.x - asks[i]!.x, spots[i]!.y - asks[i]!.y)).toBeLessThan(160);
      }
    }
  });

  it("is the same every time for the same marks", () => {
    expect(clearSpots(crowd(7, 12))).toEqual(clearSpots(crowd(7, 12)));
  });
});
