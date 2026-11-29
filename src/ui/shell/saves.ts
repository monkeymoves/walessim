// The first game's save (four-year turns), as the title sees it: the title only reads, so it loads
// without the game's code. Its prefix is a copy, pinned in saves.test.ts. The board's saved game
// reaches the title through App.tsx (src/board/ui/saveKeys.ts `savedBoard`).

/** The app's localStorage prefix (the same as the engine's SAVE_PREFIX). */
export const STORAGE_PREFIX = "etifeddiaeth.v1.";

/** localStorage key for the first game's one saved game in progress. */
export const SAVE_KEY = `${STORAGE_PREFIX}save`;

type Get = (key: string) => string | null;

const local: Get = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export function hasSavedGame(get: Get = local): boolean {
  return !!get(SAVE_KEY);
}
