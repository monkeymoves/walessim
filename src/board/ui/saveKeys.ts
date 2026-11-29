/**
 * The board's keys in this browser's storage, in one home. The game (game.ts), the picker
 * (boards.ts) and the old-save move (saves.ts) name their keys through here, and the title asks
 * `savedBoard` through App.tsx, the shell's one seam with the board (ADR 0006, 0012). It imports
 * nothing, so the title stays small. Keys are set and removed singly, never cleared: other apps
 * share this origin.
 */

/** The board last opened, so the picker opens on it and the title names its saved game. */
export const PICKED_KEY = "etifeddiaeth.board.picked";

/** The prefix every board saves under, before its id: game.yaml's `save_key` (pinned to the built models in saveKeys.test.ts). */
export const SAVE_PREFIX = "etifeddiaeth.board.v2.";

/** A board's own prefix, "etifeddiaeth.board.v2.wales.": the model's `game.save_key`. */
export const boardPrefix = (board: string): string => `${SAVE_PREFIX}${board}.`;

/** The run code of the board's game, under the board's own prefix. */
export const runKey = (prefix: string): string => `${prefix}run`;

/** Set while that game has reached 2050, so the title does not offer to carry on a finished game. */
export const endedKey = (prefix: string): string => `${prefix}ended`;

type Get = (key: string) => string | null;

const local: Get = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};

/**
 * The board #/bwrdd opens on, when it holds a game still in play: the board last opened. The
 * board's start offers Carry on for that board only, so the title names the same one, or none.
 * A game that has reached 2050 is not carried on; the start offers to see how it ended.
 */
export function savedBoard(get: Get = local): string | null {
  const id = get(PICKED_KEY);
  if (!id) return null;
  const prefix = boardPrefix(id);
  return get(runKey(prefix)) && !get(endedKey(prefix)) ? id : null;
}
