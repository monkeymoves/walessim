/**
 * Where the map's own words sit (playtest 8, must-fix 9: "Sum Sum Summer 2037", "Working:
 * Working:", rings marching into the sea). Builds under way are grouped one ring per site, so a
 * council with five builds shows one ring and a count, not five rings in a row. Every slip of words
 * is then nudged a line at a time (down, then up, then further; only up for words above a council's
 * name) until it clears the ones already placed, so no two overlap, none slides onto the name below
 * it, and none prints over what the map has there (names, stitches, rings).
 */

/** A slip of words on the map, before and after layout. `x` is its left edge, or its middle when `centre`. */
export interface Slip {
  key: string;
  x: number;
  y: number;
  text: string;
  centre?: boolean;
  /** Lower goes first and keeps its place. */
  rank: number;
  /** Move up, not down, to clear: for words that sit above a council's name, so they never slide onto it. */
  up?: boolean;
}

export interface Placed extends Slip {
  /** The box it takes, left, top, right, bottom, in host pixels. */
  box: [number, number, number, number];
}

/** A rough width of a line of small text: the map's slips are one short line each. */
export const widthOf = (text: string): number => text.length * 6.4 + 10;
export const HEIGHT = 17;

const boxOf = (s: Slip, y: number): Placed["box"] => {
  const w = widthOf(s.text);
  const left = s.centre ? s.x - w / 2 : s.x;
  return [left, y, left + w, y + HEIGHT];
};

const overlaps = (a: Placed["box"], b: Placed["box"]): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Lay the slips out, most important first; each moves a line at a time until it is clear of the
 * others and of `taken` (what the map already prints there: names, stitches, rings).
 */
export function layoutSlips(slips: Slip[], taken: readonly Placed["box"][] = []): Placed[] {
  const out: Placed[] = [];
  for (const s of [...slips].sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key))) {
    const busy = (b: Placed["box"]) => out.some((p) => overlaps(p.box, b)) || taken.some((t) => overlaps(t, b));
    // a line at a time: words above a name only upwards; the rest down, then up, then further, so each stays by its place
    let y = s.y;
    for (let i = 1; i <= 40 && busy(boxOf(s, y)); i++) y = s.y + (s.up ? -i : i % 2 ? Math.ceil(i / 2) : -i / 2) * (HEIGHT + 1);
    out.push({ ...s, y, box: boxOf(s, y) });
  }
  return out;
}

/** Group items by a key, keeping the order they came in. */
export function groupBy<T>(items: readonly T[], key: (t: T) => string): T[][] {
  const m = new Map<string, T[]>();
  for (const it of items) { const k = key(it); const g = m.get(k); if (g) g.push(it); else m.set(k, [it]); }
  return [...m.values()];
}
