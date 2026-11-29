/**
 * A fresh copy of a board state for the clock (clock.ts `act`, `tick`, `advance`), so the caller's
 * state is never changed. Most of a late game's state is its yearly frames (`history`) and its
 * ledger, which only ever grow: a frame or a ledger record is never changed once it is written
 * (`foldLedger` folds a closing year into new records). So those two lists are copied, but their
 * entries are shared with the state they came from; everything else is copied deep. This keeps
 * the copy small on All Wales, where the ledger holds about ten thousand records by 2050.
 *
 * copy-state.test.ts plays whole games with every shared entry frozen, so any code that changes
 * one in place fails there.
 */
import type { BoardState } from "./types";

/** A copy of `state` that shares nothing the clock may change, with the same keys in the same order. */
export function copyState(state: BoardState): BoardState {
  // One structuredClone call for the rest keeps any shared objects inside it shared in the copy.
  const rest: BoardState = { ...state, history: [], ledger: [] };
  const draft = structuredClone(rest);
  draft.history = state.history.slice();
  draft.ledger = state.ledger.slice();
  return draft;
}
