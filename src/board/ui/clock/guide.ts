/**
 * The first-minute guide's rules (v2-board.md 11.1, playtest 8 should fix 4), pure so they can be
 * tested. Five notes, one at a time:
 * - two read notes, pinned under the top strip's two scores: what you are trying to do (Left for
 *   2050 is your result) and what Life in the region means. They wait for "Got it", so a player
 *   who clicks a council first still reads them.
 * - three doing notes: the map, the council, the build menu. A doing note is shown only while the
 *   thing it talks about is on screen (the council note never talks about bars with no council
 *   open), and moves on when the player does what it asks. Once the player has built, they are done.
 * No note is shown over a sheet it does not describe (so none covers the Build button).
 *
 * Pause and speed are taught by the clock itself (Clock.tsx), the first time time runs, whether
 * or not the guide was skipped.
 */

export const GUIDE_NOTES = ["goal", "life", "map", "council", "build"] as const;
export type GuideNote = (typeof GUIDE_NOTES)[number];
export const GUIDE_DONE = -1;

/** The top strip score a read note is pinned under (its `data-testid`). */
export const GUIDE_ANCHOR: Partial<Record<GuideNote, string>> = { goal: "bw-score-left", life: "bw-score-life" };

/** The first doing note: the notes before it are read, and wait for "Got it". */
const FIRST_DOING = GUIDE_NOTES.indexOf("map");

export interface GuideCtx {
  /** A council is selected, so its bars and its Build button are on screen. */
  selected: boolean;
  /** The build menu is open. */
  buildOpen: boolean;
  /** Anything else is over the board: another sheet, Why?, a visit, a warning, a stop, an answer. */
  otherOpen: boolean;
  /** The player has built something. */
  built: boolean;
}

const fits: Record<GuideNote, (c: GuideCtx) => boolean> = {
  // the scores are always on screen, and their notes sit clear of the build menu and the council panel
  goal: () => true,
  life: () => true,
  map: (c) => !c.selected && !c.buildOpen,
  council: (c) => c.selected && !c.buildOpen,
  build: (c) => c.buildOpen,
};

/** The note to show at guide position `n`, or null: the first note from `n` on whose subject is on screen. */
export function guideNote(n: number, c: GuideCtx): { note: GuideNote; index: number } | null {
  if (n < 0 || c.otherOpen) return null;
  for (let i = n; i < GUIDE_NOTES.length; i++) {
    if (c.built && i >= FIRST_DOING) return null;
    const note = GUIDE_NOTES[i]!;
    if (fits[note](c)) return { note, index: i };
  }
  return null;
}

/** Where the guide goes when the player does something: on past what they did, or done once they have built. Read notes wait. */
export function guideAfter(n: number, c: GuideCtx): number {
  if (n < FIRST_DOING) return n;
  if (c.built) return GUIDE_DONE;
  if (c.buildOpen) return Math.max(n, GUIDE_NOTES.indexOf("build"));
  if (c.selected) return Math.max(n, GUIDE_NOTES.indexOf("council"));
  return n;
}

/** "Got it" on the note showing at `index`: the next note, or done after the last. */
export const guideGotIt = (index: number): number => (index + 1 >= GUIDE_NOTES.length ? GUIDE_DONE : index + 1);
