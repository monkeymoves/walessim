/**
 * The map's density rules for a board in groups (v3-wales.md section 2): All Wales at 1280 by 800
 * is under 3 pixels a km, so the smallest councils are under 30 pixels across.
 *
 * - "Wales zoom" is the whole board of a board in groups, with no group and no council in focus.
 * - At Wales zoom a council shows its fill and at most one mark, and one stitch for its working
 *   projects (with how many); build rings, pulses and momentum marks show only from group zoom in.
 * - A council drawn under 28 pixels across is not a click target at Wales zoom: a click on it
 *   zooms to its group. Every target is 24 pixels or more.
 * - Links at Wales zoom: rivers, and the strongest commuting link from each council.
 *
 * Pure, tested in mapDensity.test.ts.
 */
import type { BoardModel, CouncilCode, LinkDef } from "../engine/api";
import type { Stitch } from "../../map";
import { clearSpots } from "../../map/clearSpots";

/** A council narrower than this, in pixels, is not a click target at Wales zoom. */
export const MIN_COUNCIL_PX = 28;
/** The least size of anything the player clicks, in pixels. */
export const MIN_TARGET_PX = 24;
/** A mark at Wales zoom: one small disc, this wide. */
export const MARK_PX = 14;

type Rings = readonly (readonly (readonly number[])[])[];

/** Even-odd test: is the km point inside the outline (holes and islands included)? */
function inside(rings: Rings, x: number, y: number): boolean {
  let hit = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i]!, b = r[j]!;
      if ((a[1]! > y) !== (b[1]! > y) && x < ((b[0]! - a[0]!) * (y - a[1]!)) / (b[1]! - a[1]!) + a[0]!) hit = !hit;
    }
  }
  return hit;
}

/** Distance from a point to the nearest edge of the outline. */
function toEdge(rings: Rings, x: number, y: number): number {
  let best = Infinity;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const ax = r[j]![0]!, ay = r[j]![1]!, dx = r[i]![0]! - ax, dy = r[i]![1]! - ay;
      const len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
      best = Math.min(best, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
    }
  }
  return Math.sqrt(best);
}

/**
 * How wide a council is "across" as a place to click, in km: the widest circle that fits inside
 * it, found on a grid of about 48 points along its longer side. A thin or ragged council is a smaller target
 * than its area suggests, so this, not its area, decides whether it can be clicked.
 */
export function acrossKm(rings: Rings): number {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) for (const p of r) { x0 = Math.min(x0, p[0]!); y0 = Math.min(y0, p[1]!); x1 = Math.max(x1, p[0]!); y1 = Math.max(y1, p[1]!); }
  if (!Number.isFinite(x0)) return 0;
  const step = Math.max(0.25, Math.max(x1 - x0, y1 - y0) / 48);
  let best = 0;
  for (let x = x0 + step / 2; x < x1; x += step) {
    for (let y = y0 + step / 2; y < y1; y += step) {
      if (inside(rings, x, y)) best = Math.max(best, toEdge(rings, x, y));
    }
  }
  return 2 * best;
}

/** True when a click on a council of this size, at this scale, zooms to its group instead of choosing it. */
export const tooSmallToPick = (acrossKmValue: number, pxPerKm: number): boolean => acrossKmValue * pxPerKm < MIN_COUNCIL_PX;

/** The links drawn at Wales zoom: every river, and each council's strongest commuting link (by share, either way). */
export function walesLinks(model: BoardModel): LinkDef[] {
  const inPlay = new Set(model.game.councils);
  const best = new Map<CouncilCode, LinkDef>();
  for (const l of model.links) {
    if (l.kind !== "commute" || l.share === undefined) continue;
    for (const end of [l.from, l.to]) {
      if (!inPlay.has(end)) continue;
      const had = best.get(end);
      if (!had || (l.share ?? 0) > (had.share ?? 0) || ((l.share ?? 0) === (had.share ?? 0) && l.id < had.id)) best.set(end, l);
    }
  }
  const keep = new Set([...best.values()].map((l) => l.id));
  return model.links.filter((l) => (l.kind === "river" && (inPlay.has(l.from) || inPlay.has(l.to))) || keep.has(l.id));
}

export type WalesMarkKind = "event" | "finished" | "up" | "down";
/** Lower goes first: a council keeps only its most important mark. */
const RANK: Record<WalesMarkKind, number> = { event: 0, finished: 1, down: 2, up: 3 };

export interface WalesMark { council: CouncilCode; kind: WalesMarkKind; x: number; y: number; title: string }

/** One mark per council at most: the most important of what happened there. */
export function oneMarkEach(marks: readonly WalesMark[]): WalesMark[] {
  const out = new Map<CouncilCode, WalesMark>();
  for (const m of marks) {
    const had = out.get(m.council);
    if (!had || RANK[m.kind] < RANK[had.kind]) out.set(m.council, m);
  }
  return [...out.values()];
}

type Box = [number, number, number, number];
export const boxesOverlap = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Place the marks so none overlaps another or what the map prints (`taken`: its names, houses
 * and stitches): each sits on its council's point or as near as it fits (src/map/clearSpots.ts).
 */
export function placeMarks(marks: readonly WalesMark[], taken: readonly Box[] = []): (WalesMark & { box: Box })[] {
  const sorted = [...marks].sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.council.localeCompare(b.council));
  const spots = clearSpots(sorted.map((m) => ({ x: m.x, y: m.y, w: MARK_PX, h: MARK_PX })), taken, { gap: 2 });
  return sorted.map((m, i) => ({ ...m, x: spots[i]!.x, y: spots[i]!.y, box: spots[i]!.box }));
}

/** At Wales zoom, one stitch a place: the first there stands for the rest, with how many in all. */
export function oneStitchEach(stitches: readonly Stitch[]): Stitch[] {
  const out = new Map<string, Stitch>();
  for (const st of stitches) {
    const key = "la" in st.at ? st.at.la : `${st.at.x},${st.at.y}`;
    const had = out.get(key);
    out.set(key, had ? { ...had, count: (had.count ?? 1) + 1 } : { ...st });
  }
  return [...out.values()];
}
