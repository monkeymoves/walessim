/**
 * The first-minute guide's rules (v2-board.md 11.1, playtest 8 should fix 4), pure so they can be
 * tested. Three doing notes, one at a time: the map, the council, the build menu. A note is shown
 * only while the thing it talks about is on screen (the council note never talks about bars with no
 * council open), and moves on when the player does what it asks. The first build earns one last
 * note, a small win that names the next click: Start time (the hour round). Starting time ends the
 * guide. No note is shown over a sheet it does not describe (so none covers the Build button).
 * No read notes wait for "Got it": cold players met too much to read before their first build
 * (playtest 11, the fun round), so the guide only teaches by doing.
 *
 * Pause and speed are taught by the clock itself (Clock.tsx), the first time time runs, whether
 * or not the guide was skipped.
 */

export const GUIDE_NOTES = ["map", "council", "build", "built"] as const;
export type GuideNote = (typeof GUIDE_NOTES)[number];
export const GUIDE_DONE = -1;

export interface GuideCtx {
  /** A council is selected, so its bars and its Build button are on screen. */
  selected: boolean;
  /** The build menu is open. */
  buildOpen: boolean;
  /** Anything else is over the board: another sheet, Why?, a visit, a warning, a stop, an answer. */
  otherOpen: boolean;
  /** The player has built something. */
  built: boolean;
  /** Time has been started in this game. */
  started: boolean;
}

const fits: Record<GuideNote, (c: GuideCtx) => boolean> = {
  map: (c) => !c.built && !c.selected && !c.buildOpen,
  council: (c) => !c.built && c.selected && !c.buildOpen,
  build: (c) => !c.built && c.buildOpen,
  // once the build menu is shut, so the Start time it points at is in view
  built: (c) => c.built && !c.buildOpen,
};

/** The note to show at guide position `n`, or null: the first note from `n` on whose subject is on screen. */
export function guideNote(n: number, c: GuideCtx): { note: GuideNote; index: number } | null {
  if (n < 0 || c.otherOpen || c.started) return null;
  for (let i = n; i < GUIDE_NOTES.length; i++) {
    const note = GUIDE_NOTES[i]!;
    if (fits[note](c)) return { note, index: i };
  }
  return null;
}

/** Where the guide goes when the player does something: on past what they did, to the built note once they have built, done once time runs. */
export function guideAfter(n: number, c: GuideCtx): number {
  if (n < 0) return n;
  if (c.started) return GUIDE_DONE;
  if (c.built) return GUIDE_NOTES.indexOf("built");
  if (c.buildOpen) return Math.max(n, GUIDE_NOTES.indexOf("build"));
  if (c.selected) return Math.max(n, GUIDE_NOTES.indexOf("council"));
  return n;
}

/**
 * True while the guide walks the first build, with or without a note up (a "Got it" can leave a
 * gap until the next note's subject is on screen). The needs-you outline stays off Start time till
 * then, so it never contradicts a build menu that says "build any time" (hour round recheck).
 */
export const guideWalks = (n: number, c: GuideCtx): boolean => n >= 0 && !c.built && !c.started;

/** "Got it" on the note showing at `index`: the next note, or done after the last. */
export const guideGotIt = (index: number): number => (index + 1 >= GUIDE_NOTES.length ? GUIDE_DONE : index + 1);
