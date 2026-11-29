// Clear spots for marks on a map (Luke's notes, item 7: "icons too small to tell apart"). Each mark
// goes as near its own point as it fits: first where it asks to sit, then on widening rings round
// that point, until its box is clear of every mark placed before it, of what is already printed
// there (names, houses) and of the other marks' own points. Pure and unit free (px or km alike), so
// the place maps' numbered tags and the board's stitches share one rule. Tested in clearSpots.test.ts.
import type { Box } from "./declutter";

export interface SpotAsk {
  /** The point the mark belongs to. */
  x: number;
  y: number;
  /** The mark's size. */
  w: number;
  h: number;
  /** Where its middle would like to sit, from the point (0, 0: on it). */
  dx?: number;
  dy?: number;
}

export interface Spot {
  /** The mark's middle. */
  x: number;
  y: number;
  box: Box;
}

export interface SpotRules {
  /** Clear space kept round each mark. */
  gap?: number;
  /** Each mark's own point is kept clear of other marks, in a square this wide. */
  dot?: number;
  /** A mark whose point is inside this box (the part of the map in view) stays inside it. */
  within?: Box;
  /** How many rings out a mark may move before it gives up and takes the least crowded spot. */
  rings?: number;
}

const boxAt = (x: number, y: number, w: number, h: number, pad: number): Box => [x - w / 2 - pad, y - h / 2 - pad, x + w / 2 + pad, y + h / 2 + pad];
const inside = (b: Box, w: Box) => b[0] >= w[0] && b[1] >= w[1] && b[2] <= w[2] && b[3] <= w[3];
const area = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Place every mark, in the order asked, clear of the ones before it and of `taken`. */
export function clearSpots(asks: readonly SpotAsk[], taken: readonly Box[] = [], rules: SpotRules = {}): Spot[] {
  const gap = rules.gap ?? 2, dot = rules.dot ?? 0, rings = rules.rings ?? 14;
  const dots: Box[] = dot > 0 ? asks.map((a) => boxAt(a.x, a.y, dot, dot, 0)) : [];
  const placed: Box[] = [];
  const out: Spot[] = [];
  asks.forEach((a, i) => {
    const pad = gap / 2;
    const others = [...taken, ...dots.filter((_, j) => j !== i)];
    const keepIn = rules.within && inside([a.x, a.y, a.x, a.y], rules.within) ? rules.within : null;
    const crowd = (b: Box) => placed.reduce((s, p) => s + area(p, b) * 4, 0) + others.reduce((s, o) => s + area(o, b), 0) + (keepIn && !inside(b, keepIn) ? 1e6 : 0);
    const cx = a.x + (a.dx ?? 0), cy = a.y + (a.dy ?? 0);
    const start = Math.atan2(a.dy ?? -1, a.dx ?? 1);
    const step = Math.max(a.w, a.h) / 2 + gap, reach = Math.hypot(a.dx ?? 0, a.dy ?? 0);
    let best: { x: number; y: number; cost: number } | null = null;
    search: for (let k = 0; k <= rings; k++) {
      const n = k === 0 ? 1 : 8 * k;
      for (let j = 0; j < n; j++) {
        // alternate either side of the wished direction, so a mark moves as little as it can
        const turn = j === 0 ? 0 : (j % 2 ? 1 : -1) * Math.ceil(j / 2) * ((2 * Math.PI) / n);
        const r = reach + k * step;
        const x = k === 0 ? cx : a.x + Math.cos(start + turn) * r;
        const y = k === 0 ? cy : a.y + Math.sin(start + turn) * r;
        const b = boxAt(x, y, a.w, a.h, pad);
        const cost = crowd(b);
        if (!best || cost < best.cost) best = { x, y, cost };
        if (cost === 0) break search;
      }
    }
    const spot = { x: best!.x, y: best!.y, box: boxAt(best!.x, best!.y, a.w, a.h, 0) };
    placed.push(boxAt(spot.x, spot.y, a.w, a.h, pad));
    out.push(spot);
  });
  return out;
}
