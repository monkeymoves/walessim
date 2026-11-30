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
import { runHeader } from "../engine/api";
import { endedKey, runKey } from "./saveKeys";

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

/**
 * A game saved in this browser: one a board at most, since a new game on a board replaces its save.
 * `gameNumber` and `step` are null for a code this version cannot read (an older save).
 */
export interface SavedGame { board: BoardEntry; gameNumber: number | string | null; step: number | null; ended: boolean }

/** The games saved in this browser, in picker order (Luke's note 19: the saved games list). */
export function savedGames(offered: readonly BoardEntry[], prefix: string, get: (key: string) => string | null): SavedGame[] {
  return offered.flatMap((board): SavedGame[] => {
    const own = `${prefix}${board.id}.`;
    const code = get(runKey(own));
    if (!code) return [];
    const ended = !!get(endedKey(own));
    try {
      const h = runHeader(code);
      return [{ board, gameNumber: h.gameNumber, step: h.step, ended }];
    } catch {
      return [{ board, gameNumber: null, step: null, ended }];
    }
  });
}

/** Delete a board's saved game: its run and its ended mark, singly (other apps share this origin). */
export function forgetGame(prefix: string, board: string, remove: (key: string) => void): void {
  const own = `${prefix}${board}.`;
  remove(runKey(own));
  remove(endedKey(own));
}

/** What the picker needs from the route: the boards, the one chosen, and how to choose. */
export interface Boards {
  offered: Accessor<BoardEntry[]>;
  chosen: Accessor<string | null>;
  choose: (id: string) => void;
  /** The games saved in this browser. */
  saved: Accessor<SavedGame[]>;
  /** Delete one board's saved game. */
  forget: (id: string) => void;
}

export const BoardsContext = createContext<Boards>();

/** The picker's boards, or null where there is no list (the fixture, the rule book). */
export const useBoards = (): Boards | null => useContext(BoardsContext) ?? null;
