/**
 * The title's view of the board (ADR 0015), reached only through App.tsx and loaded only when
 * asked: the name of a saved board, and getting the board ready while the title is read. Warming
 * fetches the board's code and strings, the list of boards and the model of the board #/bwrdd will open on,
 * so Play opens the start at once; the fetched files come back from the browser's cache.
 */
import { boardModelUrl, loadBoardIndex, type BoardIndex } from "../model";
import { offeredBoards, openingBoard } from "./boards";
import { PICKED_KEY } from "./saveKeys";

let index: Promise<BoardIndex | null> | null = null;

/** The list of boards (public/boards.json), fetched once; null if it cannot be read. */
function boardIndex(): Promise<BoardIndex | null> {
  index ??= loadBoardIndex().catch(() => null);
  return index;
}

/** A board's name, from the list of boards. */
export async function boardName(id: string): Promise<BoardIndex["boards"][number]["name"] | null> {
  return (await boardIndex())?.boards.find((b) => b.id === id)?.name ?? null;
}

/** Fetch what the board's start needs. Never throws. */
export async function warmBoard(): Promise<void> {
  try {
    const [list, game] = await Promise.all([boardIndex(), import("./game"), import("./index"), import("../../i18n/strings")]);
    const id = openingBoard(offeredBoards(list), game.store.get(PICKED_KEY));
    if (id) await fetch((import.meta.env?.BASE_URL ?? "/") + boardModelUrl(id), { priority: "low" } as RequestInit);
  } catch { /* the board loads as it would have */ }
}
