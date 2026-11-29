/**
 * Boards (docs/design/v3-wales.md section 1, ADR 0009): one rule set, several boards. A board is a
 * list of councils plus its regional content, as data in model/board/boards/<id>/. The engine
 * reads the board in play from the compiled model's `game`. Import through `./types` or `./api`.
 */
import type { BoardCalendar } from "./types-clock";
import type { CouncilCode, CouncilFlag, StubDef, Text } from "./types-model";

/** A board's id: its folder name under model/board/boards/, e.g. "southeast". */
export type BoardId = string;

/**
 * An area: a named set of a board's councils that shared content names (`area: edge`), so one set
 * of conditions serves every board. Every board defines `core` (the cities) and `edge` (the
 * councils the cities can leave behind); each map group is an area too.
 */
export type AreaId = string;

/** One of the groups of councils the player reads at a glance on a big board (All Wales: five). */
export interface MapGroupDef {
  id: AreaId;
  name: Text;
  councils: CouncilCode[];
}

/** model/board/boards/<id>/board.yaml, as written. */
export interface BoardFile {
  /** The board's name, e.g. South East Wales. Compiled into `game.region`. */
  name: Text;
  /** Councils in play, in display order. */
  councils: CouncilCode[];
  /**
   * Each area as the flags (model/authorities.yaml) that put a council of the board in it, any one
   * of them, or council codes named outright (a board with no city names its core councils).
   */
  areas: Record<AreaId, (CouncilFlag | CouncilCode)[]>;
  /** The map groups, in order. Empty on a board small enough to read whole. */
  map_groups: MapGroupDef[];
  /** Places off the board, shown at the map edge (scripts/board/commute-cut.ts). */
  stubs: BoardStub[];
  /** Stops this board switches on or off by default, over game.yaml's. */
  stops?: Partial<BoardCalendar["stops"]>;
  /** One or two short sentences for the picker: what the board is about. */
  about?: Text;
  /** False keeps a built board off the picker until its bot table passes. Absent means offered. */
  offered?: boolean;
  /**
   * The board's own rule numbers, `{ <rule id>: { <param>: value } }`: each sets that param's
   * default on this board only (a game rule, tuned like the shared one). The build widens the
   * param's range to hold it and fails on a rule or param that is not there. Dials still override it.
   */
  rules?: Record<string, Record<string, number>>;
  /** Ids of projects and events in model/board/optional.yaml this board takes, as if they were its own. */
  uses?: string[];
}

/**
 * A stub in board.yaml: the id alone of a shared place in England (model/data/board-commute-wales.json
 * `stubs`), or the board's own stub with a name, a centre in the km frame and `folds`, the council
 * or authority codes whose workplaces count as the stub (a regional board folds its Welsh neighbours).
 */
export interface BoardStub {
  id: StubDef["id"];
  name?: Text;
  centre?: [number, number];
  folds?: string[];
}

/** What the compiled model's `game` adds to the calendar: the board in play. */
export interface BoardSetup {
  board: BoardId;
  /** The board's name (board.yaml `name`), e.g. South East Wales. */
  region: Text;
  /** Councils in play, in display order. */
  councils: CouncilCode[];
  /** Every area's councils, in display order: `core`, `edge` and each map group. */
  areas: Record<AreaId, CouncilCode[]>;
  /** The map groups in order; their councils are `areas[id]`. */
  map_groups: { id: AreaId; name: Text }[];
  /** The picker's lines about the board, and whether it is offered (board.yaml). */
  about?: Text;
  offered?: boolean;
}

/** The compiled `game`: the calendar every board shares, and the board in play. */
export type BoardGame = BoardCalendar & BoardSetup;
