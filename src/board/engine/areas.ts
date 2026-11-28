/**
 * Areas of the board in play (types-board.ts, ADR 0009): `core`, `edge` and each map group, as
 * each board defines them. Shared content names an area, never a flag that only one board means.
 */
import type { AreaId, BoardModel, CouncilCode } from "./types";

/** The councils of an area, in display order, or every council in play without one. An area the board does not define has none. */
export function inArea(model: BoardModel, area?: AreaId): CouncilCode[] {
  if (area === undefined) return [...model.game.councils];
  return [...(model.game.areas[area] ?? [])];
}

/** Is this council in the area? */
export function isInArea(model: BoardModel, code: CouncilCode, area: AreaId): boolean {
  return model.game.areas[area]?.includes(code) ?? false;
}

/**
 * A board size: `share` of the board's councils, rounded, at least `least` and at most all of
 * them. So a rule says "the lowest three in ten" once, and means 3 on the South East and 7 on All Wales.
 */
export function boardCount(model: BoardModel, share: number, least = 0): number {
  const n = model.game.councils.length;
  return Math.max(Math.min(least, n), Math.min(n, Math.round(share * n)));
}
