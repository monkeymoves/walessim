/**
 * Package 10 (content and words): reads the model/board files it owns, for the content tests:
 * the shared files and each board's own (model/board/boards/<id>/, ADR 0009).
 * `contentModel(board)` is the fixture with every content section swapped for one board's real
 * content, so the checks do not wait on files owned by other packages (rules, groups, futures,
 * councils, links).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { boardPlaces, foldBoard } from "../../../scripts/board/board-content";
import { awayFrom, withoutOtherBoards } from "../../../scripts/board/other-boards";
import { BOARD_FOLDER_FILES } from "../model";
import { boardFixture, gateRules } from "../engine/fixture";
import type { BoardModel, CouncilCode, CouncilDef, EventDef, PlaceDef, ProjectDef, Text } from "../engine/types";

export const root = join(__dirname, "..", "..", "..");
const boardDir = join(root, "model", "board");
const read = (rel: string): unknown => yaml.load(readFileSync(join(boardDir, rel), "utf8"));

const OWNED = [
  "projects.yaml", "tree.yaml", "pairs.yaml", "laws.yaml", "events.yaml", "starts.yaml", "endings.yaml", "letters.yaml", "story.yaml", "optional.yaml",
].filter((f) => existsSync(join(boardDir, f)));
export const placeFiles = readdirSync(join(boardDir, "places")).filter((f) => f.endsWith(".yaml")).map((f) => `places/${f}`);
/** The boards game.yaml lists, the first the default, then any other board folder (a board being written is checked too). */
export const boardIds = (() => {
  const listed = (read("game.yaml") as { boards: string[] }).boards;
  const folders = readdirSync(join(boardDir, "boards"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  return [...listed, ...folders.filter((f) => !listed.includes(f))];
})();
/** Each board's content files, as "boards/<id>/<file>" (board.yaml is read for its councils and areas only). */
export const boardFiles = boardIds.flatMap((id) => Object.keys(BOARD_FOLDER_FILES).filter((f) => f !== "board.yaml").map((f) => `boards/${id}/${f}`).filter((f) => existsSync(join(boardDir, f))));

export const parsed = Object.fromEntries([...OWNED, ...placeFiles, ...boardFiles].map((f) => [f, read(f)])) as Record<string, Record<string, unknown>>;

const folderOf = (id: string) => {
  const prefix = `boards/${id}/`;
  return Object.fromEntries(boardFiles.filter((f) => f.startsWith(prefix)).map((f) => [f.slice(prefix.length), parsed[f]]));
};
const folders = Object.fromEntries(boardIds.map((id) => [id, folderOf(id)]));
/** A board's board.yaml: its councils and the areas it defines. */
export const boardFile = (id: string) => read(`boards/${id}/board.yaml`) as { councils: CouncilCode[]; areas: Record<string, string[]>; map_groups: { id: string }[] };

/** The shared content files with one board's folder folded in, as the build does. */
function folded(id: string): Record<string, Record<string, unknown>> {
  const files = Object.fromEntries(OWNED.map((f) => [f, parsed[f]]));
  // board.yaml carries `uses`, what the board takes from optional.yaml
  const withBoard = Object.fromEntries(boardIds.map((b) => [b, { ...folders[b], "board.yaml": boardFile(b) }]));
  return withoutOtherBoards(foldBoard(files, withBoard[id]!, id), {}, awayFrom(files, withBoard, id)).files as Record<string, Record<string, unknown>>;
}

/**
 * The fixture with every content section swapped for one board's real content (the default board
 * unless named): its folded files, and the places on its councils, with visits to places on other
 * boards left out as the build leaves them out. The fixture keeps its own councils and gains the
 * board's area names, so the area checks see what the content names.
 */
export function contentModel(board: string = boardIds[0]!): BoardModel {
  const f = folded(board);
  const list = <T>(file: string, key: string) => (f[file]?.[key] ?? []) as T[];
  const m = boardFixture();
  m.branches = list("tree.yaml", "branches");
  m.rules = [...m.rules.filter((r) => !r.id.startsWith("need:")), ...gateRules(m.branches, (parsed["tree.yaml"] as { gate_notes?: Record<string, Text> }).gate_notes)];
  m.pairs = list("pairs.yaml", "pairs");
  m.laws = list("laws.yaml", "laws");
  m.starts = list("starts.yaml", "starts");
  m.endings = list("endings.yaml", "endings");
  m.letters = list("letters.yaml", "letters");
  m.chapters = list("story.yaml", "chapters");
  const b = boardFile(board);
  const allPlaces = placeFiles.map((x) => parsed[x] as unknown as PlaceDef);
  const projects = list<ProjectDef>("projects.yaml", "projects");
  const events = list<EventDef>("events.yaml", "events");
  m.places = boardPlaces(allPlaces, b.councils, projects, events.map((e) => e.id));
  m.projects = projects;
  m.events = events;
  for (const a of [...Object.keys(b.areas), ...b.map_groups.map((g) => g.id)]) m.game.areas[a] ??= [];
  // Councils the places name that the three council fixture lacks: same shape, new code.
  const have = new Set(m.councils.map((c) => c.code));
  for (const p of m.places) {
    if (have.has(p.council)) continue;
    const c: CouncilDef = { ...structuredClone(m.councils[0]!), code: p.council };
    m.councils.push(c);
    have.add(p.council);
  }
  return m;
}

/** Every {en, cy} text in a parsed value, with its path. */
export function texts(node: unknown, path = ""): { path: string; t: Text }[] {
  if (Array.isArray(node)) return node.flatMap((x, i) => texts(x, `${path}[${i}]`));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (typeof o.en === "string" && typeof o.cy === "string") return [{ path, t: o as unknown as Text }];
    return Object.entries(o).flatMap(([k, v]) => texts(v, path ? `${path}.${k}` : k));
  }
  return [];
}

/** The `{slot}` names in a string, sorted. */
export const slots = (s: string): string[] => [...s.matchAll(/\{([a-z_]+)\}/g)].map((x) => x[1]!).sort();

/** model/i18n/<lang>/board.json. */
export const boardWords = (lang: "en" | "cy"): Record<string, unknown> =>
  JSON.parse(readFileSync(join(root, "model", "i18n", lang, "board.json"), "utf8")) as Record<string, unknown>;
