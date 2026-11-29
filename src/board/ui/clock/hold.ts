/**
 * What is open over the board, and why the clock is held (playtest 8, must fix 2). One pure
 * function says what the board screen draws (`overlays`), and the hold reads the same list, so
 * the clock can only be held by something the player can see and close. A sheet that is set but
 * not drawn (the build menu after its council was closed, a past term with no report) holds
 * nothing. hold.test.ts runs every combination and checks that no state leaves the clock stuck.
 *
 * One lane, one card at a time (cold playtest 10, must fix 11: a tier card over the reopened term
 * report, an election card over an event). The lane between the build menu and the council panel
 * holds one card: an event to answer, or else the first stop. While a card is up, what the player
 * had open in the lane (a past term report, a warning, the branches, the laws) steps aside, still
 * open, and comes back as it was once the card is answered. So no card is ever drawn over another.
 * TermReport.tsx (package C) steps aside by the same rule.
 *
 * A council open holds the clock too, quietly (Luke, 29 Nov 2026: at Fast you only reacted to
 * events). It is not an overlay: the council panel sits beside the map, so `holdOf` reads
 * `selected` itself, after every reading, and ./waiting.ts never flashes for it. Play closes it.
 */

export type SheetKind = null | "build" | "tree" | "laws" | "settings";

/** What the screen knows, as plain flags. */
export interface Screenful {
  /** The game's phase, or null before a game. */
  phase: "play" | "respond" | "ended" | null;
  /** An event waits for an answer (the engine sets this with phase "respond"). */
  answerWaiting: boolean;
  /** Stops waiting on screen. */
  queued: number;
  /** The page is hidden. */
  hidden: boolean;
  /** The player's "hold the clock while I read" setting. */
  holdWhileReading: boolean;
  sheet: SheetKind;
  /** A council is selected (the build menu is drawn only beside one). */
  selected: boolean;
  why: boolean;
  visit: boolean;
  warning: boolean;
  /** A past term was opened and its report exists. */
  term: boolean;
}

/** Things a player reads over the board. Each one has its own close button. */
export type Reading = "build" | "tree" | "laws" | "settings" | "why" | "visit" | "warning" | "term";
export type Overlay = "answer" | "stop" | Reading;

/** A card waits: an event to answer, or a stop. */
const cardWaits = (s: Screenful): boolean => (s.phase === "respond" && s.answerWaiting) || s.queued > 0;

/** Things the player opens that sit where a card would: they step aside while a card is up. */
export const LANE_READING: readonly Reading[] = ["term", "warning", "tree", "laws"];

/** Everything drawn over the board now, in drawing order. At most one card in the lane: an answer, or else the first stop. */
export function overlays(s: Screenful): Overlay[] {
  const out: Overlay[] = [];
  const answer = s.phase === "respond" && s.answerWaiting;
  const card = cardWaits(s);
  if (s.sheet === "build" && s.selected) out.push("build");
  if (s.warning && !card) out.push("warning");
  if (s.sheet === "settings" || ((s.sheet === "tree" || s.sheet === "laws") && !card)) out.push(s.sheet);
  if (s.term && !card) out.push("term");
  if (answer) out.push("answer");
  else if (s.queued > 0) out.push("stop");
  if (s.why) out.push("why");
  if (s.visit) out.push("visit");
  return out;
}

const READING_ORDER: Reading[] = ["visit", "why", "build", "tree", "laws", "settings", "warning", "term"];

/** "council": a council's panel is open, so the player can look around with time stopped (Luke, 29 Nov 2026). */
export type HoldReason = "ended" | "answer" | "stop" | "hidden" | "council" | Reading;

/** Why the clock may not run now, or null when it may. Only something on screen (or 2050, or a hidden page) can hold it. */
export function holdOf(s: Screenful): HoldReason | null {
  if (s.phase === null || s.phase === "ended") return "ended";
  const shown = overlays(s);
  if (shown.includes("answer")) return "answer";
  if (shown.includes("stop")) return "stop";
  if (s.hidden) return "hidden";
  if (s.holdWhileReading) {
    const r = READING_ORDER.find((k) => shown.includes(k));
    if (r) return r;
    // a council open is for looking: time stops until it is closed or Play is pressed
    if (s.selected) return "council";
  }
  return null;
}
