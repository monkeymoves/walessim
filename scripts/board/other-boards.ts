/**
 * Shared content may name a project that only some boards have: the South East's valleys branch
 * cuts heat and fuel events, and pairs a health hub with buses that meet the trains. On a board
 * without that project the line has nothing to name, so the build leaves it out, the way a place
 * is offered only by projects on the board (board-content.ts `boardPlaces`). This keeps one home
 * for each line: a board never copies a shared event to drop one name from it (ADR 0009).
 *
 * Only a project that lives in another board's branch.yaml, and is not also a shared project, is
 * left out: a board's entry with a shared id replaces the shared entry on that board only (ADR
 * 0009), so every other board keeps the shared one and its lines. Any other unknown name
 * stays in, so a typo still fails the cross check. Lines whose meaning would change without the
 * name (an ending's keystone, a start's free project) are not touched and fail the cross check.
 */
import type { BoardId, EventDef, PairDef, PlaceDef, ProjectDef } from "../../src/board/engine/types";
import { optionalFor, type BoardFolder } from "./board-content";

type Raw = Record<string, unknown>;

const branchProjects = (folder: BoardFolder | undefined): string[] =>
  ((folder?.["branch.yaml"] as { projects?: ProjectDef[] } | undefined)?.projects ?? []).map((p) => p.id);

/** The ids in the shared projects.yaml of a set of content files (for `otherBoardsProjects`). */
export const sharedProjectIds = (files: Raw): string[] =>
  ((files["projects.yaml"] as { projects?: { id: string }[] } | undefined)?.projects ?? []).map((p) => p.id);

/**
 * Projects of other boards' first branches that this board does not have. `shared` is the ids in
 * the shared projects.yaml: one of them is on every board, even where another board replaces it.
 */
export function otherBoardsProjects(boards: Record<BoardId, BoardFolder>, id: BoardId, shared: Iterable<string> = []): Set<string> {
  const mine = new Set([...branchProjects(boards[id]), ...shared]);
  return new Set(Object.entries(boards).filter(([b]) => b !== id).flatMap(([, f]) => branchProjects(f)).filter((p) => !mine.has(p)));
}

/**
 * Every project this board does not have: other boards' own, and the optional projects
 * (model/board/optional.yaml) it does not take. The one list the build and the content tests use.
 */
export function awayFrom(files: Raw, boards: Record<BoardId, BoardFolder>, id: BoardId): Set<string> {
  const unused = optionalFor(files, boards[id] ?? {}, id).unused;
  return new Set([...otherBoardsProjects(boards, id, sharedProjectIds(files)), ...unused]);
}

/** A pair with no other board's project in it. */
const pairOn = (p: PairDef, away: Set<string>) => !away.has(p.project) && p.partners.every((x) => !("project" in x) || !away.has(x.project));

/** An event without the size rules and preparations that name another board's projects. */
function eventOn(e: EventDef, away: Set<string>): EventDef {
  return {
    ...e,
    size: e.size.filter((s) => s.when.every((c) => c.kind !== "project" || c.project === undefined || !away.has(c.project))),
    prepared_by: e.prepared_by.filter((p) => !away.has(p)),
  };
}

/** A place is left off when the project it scales is another board's. */
const placeOn = (p: PlaceDef, away: Set<string>) => p.scales === undefined || !away.has(p.scales);

/** A kept place, offered by none of another board's projects (a place names several since Luke's notes, item 4). */
const placeWithout = (p: PlaceDef, away: Set<string>): PlaceDef =>
  p.offered_by.projects ? { ...p, offered_by: { ...p.offered_by, projects: p.offered_by.projects.filter((x) => !away.has(x)) } } : p;

/** The folded files and places with every line naming another board's project left out (see the header). */
export function withoutOtherBoards(files: Record<string, unknown>, places: Record<string, unknown>, away: Set<string>): { files: Record<string, unknown>; places: Record<string, unknown> } {
  if (away.size === 0) return { files, places };
  const out = { ...files };
  const pairs = (files["pairs.yaml"] as { pairs?: PairDef[] } | undefined)?.pairs;
  if (pairs) out["pairs.yaml"] = { ...(files["pairs.yaml"] as Raw), pairs: pairs.filter((p) => pairOn(p, away)) };
  const events = (files["events.yaml"] as { events?: EventDef[] } | undefined)?.events;
  if (events) out["events.yaml"] = { ...(files["events.yaml"] as Raw), events: events.map((e) => eventOn(e, away)) };
  const kept = Object.entries(places).filter(([, p]) => placeOn(p as PlaceDef, away));
  return { files: out, places: Object.fromEntries(kept.map(([id, p]) => [id, placeWithout(p as PlaceDef, away)])) };
}
