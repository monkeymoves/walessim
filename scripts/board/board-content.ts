/**
 * Fold one board's folder (model/board/boards/<id>/, ADR 0009) into the shared model files, so
 * the rest of the build sees one set of files for the board in play:
 *
 * - board.yaml gives the board in play (`game`), its areas from the councils' flags, and its stubs.
 * - branch.yaml puts the board's first branch before the shared branches, and its projects in.
 * - starts.yaml and events.yaml add to the shared lists; an entry with a shared id replaces it.
 * - board.yaml `uses` takes projects and events from model/board/optional.yaml, as if the board's own.
 * - words.yaml renames text fields of entries by section and id, after the model is assembled.
 * - board.yaml `rules` sets the board's own defaults for shared rule params (`withBoardRules`).
 * - Places come from the shared places/ folder: a board takes every place whose council it holds,
 *   and a project or event on it offers only those.
 */
import type { BoardCalendar, BoardFile, BoardGame, BoardId, BoardRule, BranchDef, CouncilCode, CouncilFlag, EventDef, PlaceDef, ProjectDef, Text } from "../../src/board/engine/types";
import { WORD_SECTIONS } from "../../src/board/model";

type Raw = Record<string, unknown>;
/** A board's parsed folder files by name ("board.yaml", "branch.yaml"). */
export type BoardFolder = Record<string, unknown>;

/** Thrown for a board folder that cannot be folded in. scripts/board/assemble.ts reports it. */
export class BoardFolderError extends Error {
  override name = "BoardFolderError";
}

/** The compiled `game`: the shared calendar and the board in play, its areas worked out from flags. */
export function boardGame(calendar: BoardCalendar & { boards?: unknown; note?: unknown }, id: BoardId, board: BoardFile, flagsOf: (code: CouncilCode) => CouncilFlag[]): BoardGame {
  const { boards: _boards, note: _note, ...cal } = calendar;
  const areas: Record<string, CouncilCode[]> = {};
  for (const [area, flags] of Object.entries(board.areas)) areas[area] = board.councils.filter((c) => flags.includes(c) || flagsOf(c).some((f) => flags.includes(f)));
  for (const g of board.map_groups) {
    if (areas[g.id]) throw new BoardFolderError(`boards/${id}: map group ${g.id} has the name of an area`);
    areas[g.id] = board.councils.filter((c) => g.councils.includes(c));
    const off = g.councils.filter((c) => !board.councils.includes(c));
    if (off.length > 0) throw new BoardFolderError(`boards/${id}: map group ${g.id} names councils not on the board: ${off.join(", ")}`);
  }
  return {
    ...cal,
    board: id, region: board.name, councils: [...board.councils], areas,
    map_groups: board.map_groups.map((g) => ({ id: g.id, name: g.name })),
    stops: { ...cal.stops, ...board.stops } as BoardCalendar["stops"],
    save_key: `${cal.save_key}${id}.`,
    ...(board.about ? { about: board.about } : {}),
    ...(board.offered !== undefined ? { offered: board.offered } : {}),
  };
}

/** The shared list with the board's entries added; an entry with a shared id takes its place. */
function mergeById<T extends { id: string }>(shared: T[], own: T[]): T[] {
  const byId = new Map(own.map((x) => [x.id, x]));
  const out = shared.map((x) => byId.get(x.id) ?? x);
  return [...out, ...own.filter((x) => !shared.some((s) => s.id === x.id))];
}

/**
 * Projects in tree order: each branch's projects in file order, branch by branch, and the legacy
 * projects (which come after a keystone) after all the rest, again branch by branch.
 */
function treeOrder(projects: ProjectDef[], branches: BranchDef[]): ProjectDef[] {
  const at = (p: ProjectDef) => (p.legacy_of ? branches.length : 0) + branches.findIndex((b) => b.id === p.branch);
  return projects.map((p, i) => ({ p, i })).sort((a, b) => at(a.p) - at(b.p) || a.i - b.i).map((x) => x.p);
}

const listOf = (file: unknown, key: string): Raw[] | undefined => (file ? ((file as Raw)[key] as Raw[]) : undefined);

/**
 * What a board takes from model/board/optional.yaml (board.yaml `uses`), in that file's order, and
 * the optional projects it leaves (their shared lines are left out, scripts/board/other-boards.ts).
 * Fails on a `uses` id that is not there, so a stale name is caught.
 */
export function optionalFor(files: Record<string, unknown>, folder: BoardFolder, id: BoardId): { projects: ProjectDef[]; events: EventDef[]; unused: string[] } {
  const opt = files["optional.yaml"] as { projects?: ProjectDef[]; events?: EventDef[] } | undefined;
  const uses = (folder["board.yaml"] as BoardFile | undefined)?.uses ?? [];
  const projects = opt?.projects ?? [], events = opt?.events ?? [];
  const unknown = uses.filter((u) => !projects.some((p) => p.id === u) && !events.some((e) => e.id === u));
  if (unknown.length > 0) throw new BoardFolderError(`boards/${id}/board.yaml uses: not in model/board/optional.yaml: ${unknown.join(", ")}`);
  return { projects: projects.filter((p) => uses.includes(p.id)), events: events.filter((e) => uses.includes(e.id)), unused: projects.filter((p) => !uses.includes(p.id)).map((p) => p.id) };
}

/** The shared files with the board's folder folded in (see the header). Places are filtered in `boardPlaces`. */
export function foldBoard(files: Record<string, unknown>, folder: BoardFolder, id: BoardId = "board"): Record<string, unknown> {
  const { "optional.yaml": _optional, ...out } = files;
  const taken = optionalFor(files, folder, id);
  const branch = folder["branch.yaml"] as { branch: BranchDef; projects: ProjectDef[] } | undefined;
  const own = branch ? { ...branch, projects: [...taken.projects, ...branch.projects] } : undefined;
  const tree = files["tree.yaml"] as { branches: BranchDef[] } | undefined;
  if (tree) {
    const branches = own ? [own.branch, ...tree.branches.filter((b) => b.id !== own.branch.id)] : tree.branches;
    out["tree.yaml"] = { ...tree, branches };
    const shared = listOf(files["projects.yaml"], "projects") as ProjectDef[] | undefined;
    if (shared) out["projects.yaml"] = { ...(files["projects.yaml"] as Raw), projects: treeOrder(mergeById(shared, own?.projects ?? taken.projects), branches) };
  }
  for (const [name, key] of [["starts.yaml", "starts"], ["events.yaml", "events"]] as const) {
    const folderList = listOf(folder[name], key);
    const mine = key === "events" && taken.events.length > 0 ? [...(taken.events as unknown as Raw[]), ...(folderList ?? [])] : folderList;
    if (!mine) continue;
    out[name] = { ...((files[name] as Raw | undefined) ?? {}), [key]: mergeById((listOf(files[name], key) ?? []) as { id: string }[], mine as { id: string }[]) };
  }
  return out;
}

/** The places on this board (their council is in play), offered only by projects and events on it. */
export function boardPlaces(places: PlaceDef[], councils: CouncilCode[], projects: ProjectDef[], eventIds: string[]): PlaceDef[] {
  return places.filter((p) => councils.includes(p.council)).map((p) => ({
    ...p,
    offered_by: Object.fromEntries(Object.entries({
      projects: p.offered_by.projects?.filter((x) => projects.some((d) => d.id === x)),
      events: p.offered_by.events?.filter((x) => eventIds.includes(x)),
    }).filter(([, v]) => v !== undefined)),
  }));
}

/** Rename text fields from the board's words.yaml. Fails on an id or field that is not there, so a stale rename is caught. */
export function applyWords<M extends Record<string, unknown>>(model: M, words: unknown, id: BoardId): M {
  if (!words) return model;
  const out = { ...model } as Record<string, unknown>;
  for (const section of WORD_SECTIONS) {
    const renames = (words as Record<string, Record<string, Record<string, Text>>>)[section];
    if (!renames) continue;
    const list = structuredClone(out[section] as Raw[]);
    for (const [entry, fields] of Object.entries(renames)) {
      const x = list.find((e) => e.id === entry);
      if (!x) throw new BoardFolderError(`boards/${id}/words.yaml: no ${section} entry ${entry} on this board`);
      for (const [field, value] of Object.entries(fields)) {
        const was = x[field] as Raw | undefined;
        if (!was || typeof was.en !== "string") throw new BoardFolderError(`boards/${id}/words.yaml: ${section}.${entry}.${field} is not a text field`);
        x[field] = value;
      }
    }
    out[section] = list;
  }
  return out as M;
}

/**
 * The rule cards with the board's own defaults (board.yaml `rules`): each named param takes the
 * board's value as its default, its range widened to hold it. Fails on a rule or param that is
 * not on the cards, so a stale name is caught.
 */
export function withBoardRules(rules: BoardRule[], own: BoardFile["rules"], id: BoardId): BoardRule[] {
  if (!own) return rules;
  const out = structuredClone(rules);
  for (const [ruleId, params] of Object.entries(own)) {
    const card = out.find((r) => r.id === ruleId);
    if (!card) throw new BoardFolderError(`boards/${id}/board.yaml rules: no rule card ${ruleId}`);
    for (const [name, value] of Object.entries(params)) {
      const p = card.params[name];
      if (!p) throw new BoardFolderError(`boards/${id}/board.yaml rules: rule ${ruleId} has no param ${name}`);
      card.params[name] = { ...p, default: value, min: Math.min(p.min, value), max: Math.max(p.max, value) };
    }
  }
  return out;
}
