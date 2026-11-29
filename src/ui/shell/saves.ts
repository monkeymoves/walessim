// The first game's save key (four-year turns). The game is retired from the title (ADR 0017), so
// the title no longer reads it; the game at #/yfory still saves here (src/ui/game/save.ts). Its
// prefix is a copy, pinned in saves.test.ts.

/** The app's localStorage prefix (the same as the engine's SAVE_PREFIX). */
export const STORAGE_PREFIX = "etifeddiaeth.v1.";

/** localStorage key for the first game's one saved game in progress. */
export const SAVE_KEY = `${STORAGE_PREFIX}save`;
