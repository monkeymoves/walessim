/**
 * What Play does (the clock's button and Space). Cold playtest 11, must fix 2: three players
 * pressed Play with the build menu, the branches or the laws open, and nothing moved, because the
 * open sheet held the clock ("Waiting while the build menu is open"). So Play closes whatever the
 * player was reading that holds the clock (a sheet, Why?, a warning, a past term report) and time
 * runs. A card is never closed by Play: on a card Play and Space set what time does after it
 * (./session.ts). A place visit is not closed either: it covers the board, Play included.
 *
 * A council open holds the clock too, so the player can look around (Luke, 29 Nov 2026). Play then
 * closes the council as well, with anything open beside it, and time runs.
 */
import { batch } from "solid-js";
import type { Game } from "../game";
import { holdOf, overlays, type Reading, type Screenful } from "./hold";

/** Readings Play may close: every one but a place visit. */
const CLOSABLE: readonly Reading[] = ["build", "tree", "laws", "settings", "why", "warning", "term"];

/** What Play closes first: everything the player was reading, when one of them holds the clock. Empty when Play only plays or pauses. */
export function readingsToClose(s: Screenful): Reading[] {
  const held = holdOf(s);
  if (!held || !(held === "council" || CLOSABLE.includes(held as Reading))) return [];
  return overlays(s).filter((o): o is Reading => CLOSABLE.includes(o as Reading));
}

/** Play closes the open council too, when what holds the clock is the council or something open beside it. */
export function closesCouncil(s: Screenful): boolean {
  const held = holdOf(s);
  return s.selected && s.holdWhileReading && !!held && (held === "council" || CLOSABLE.includes(held as Reading));
}

function close(game: Game, r: Reading): void {
  switch (r) {
    case "why": game.setWhyAt(null); break;
    case "warning": game.setWarning(null); break;
    case "term": game.setTermOpen(null); break;
    case "visit": break;
    default: game.setSheet(null);
  }
}

/** Play pressed: close what holds the clock and run, or else play or pause as before. */
export function pressPlay(game: Game): void {
  const c = game.clock;
  const s = c.screenful();
  const shut = readingsToClose(s);
  const council = closesCouncil(s);
  if (!shut.length && !council) { c.toggle(); return; }
  batch(() => {
    for (const r of shut) close(game, r);
    if (council) game.setSelected(null);
    if (!c.playing()) c.play();
  });
}
