/**
 * The boards on offer at #/bwrdd (v3-wales.md section 1, ADR 0009): the picker's list, which board
 * it opens on, and which boards hold a saved game. Pure, tested in boards.test.ts.
 *
 * The list is data: public/boards.json, written by the build from game.yaml's `boards:`. A board
 * the build marks `offered: false` (built, but its bot table not yet passed) is left off the
 * picker; the first board offered is the default.
 */
import { createContext, useContext, type Accessor } from "solid-js";
import type { BoardIndex } from "../model";
import { runKey } from "./saveKeys";

/** One board as the picker shows it. `about` is the board's two lines, when the build writes them. */
export type BoardEntry = BoardIndex["boards"][number];

/** The boards to offer, in picker order. */
export function offeredBoards(index: BoardIndex | null): BoardEntry[] {
  return ((index?.boards ?? []) as BoardEntry[]).filter((b) => b.offered !== false);
}

/** The board the picker opens on: the one last played in this browser if it is still offered, else the first. */
export function openingBoard(offered: readonly BoardEntry[], lastPlayed: string | null): string | null {
  return offered.find((b) => b.id === lastPlayed)?.id ?? offered[0]?.id ?? null;
}

/**
 * The save prefix every board shares (game.yaml's `save_key`), read from one board's own prefix:
 * "etifeddiaeth.board.v2.southeast." gives "etifeddiaeth.board.v2.".
 */
export function sharedPrefix(boardSaveKey: string, boardId: string): string {
  const own = `${boardId}.`;
  return boardSaveKey.endsWith(own) ? boardSaveKey.slice(0, -own.length) : boardSaveKey;
}

/** The boards with a game saved in this browser, by id. */
export function boardsWithSaves(offered: readonly BoardEntry[], prefix: string, get: (key: string) => string | null): Set<string> {
  return new Set(offered.filter((b) => !!get(runKey(`${prefix}${b.id}.`))).map((b) => b.id));
}

/** What the picker needs from the route: the boards, the one chosen, and how to choose. */
export interface Boards {
  offered: Accessor<BoardEntry[]>;
  chosen: Accessor<string | null>;
  choose: (id: string) => void;
  /** Boards with a saved game. */
  saved: Accessor<Set<string>>;
}

export const BoardsContext = createContext<Boards>();

/** The picker's boards, or null where there is no list (the fixture, the rule book). */
export const useBoards = (): Boards | null => useContext(BoardsContext) ?? null;
