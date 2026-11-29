// The ways in on the title screen (Luke's notes 6 and 9), worked out from what this visitor has:
// the screen size and the games saved in this browser. Pure, tested in homeWays.test.ts.
//
// A newcomer on a big screen gets one stamp: the game on the map (the board). The first game, in
// four-year turns, is the other way to play, named for what it is. Each game says "Carry on" only
// when it holds a saved game. A phone cannot play either game, so it gets the atlas and the rule
// book, with a plain line that the games want a laptop or a tablet (the `phone` key).

export type WayId = "bwrdd" | "yfory" | "heddiw" | "llyfr";

export interface Way {
  id: WayId;
  /** The route it opens. */
  href: `#/${WayId}`;
  /** shell.json keys for the button and the line beside it. */
  label: string;
  note: string;
  /** The one stamp on the sheet. */
  main: boolean;
}

export interface Visitor {
  narrow: boolean;
  /** The board #/bwrdd would carry on, if it holds a saved game (src/board/ui/saveKeys.ts savedBoard, through App.tsx). */
  boardSaved: boolean;
  /** The first game holds a saved game. */
  turnsSaved: boolean;
}

const way = (id: WayId, label: string, note: string, main = false): Way => ({ id, href: `#/${id}`, label, note, main });

export function homeWays(v: Visitor): Way[] {
  const look = [way("heddiw", "shell.title.explore", "shell.title.exploreNote", v.narrow), way("llyfr", "shell.title.read", "shell.title.readNote")];
  if (v.narrow) return look;
  return [
    v.boardSaved
      ? way("bwrdd", "shell.title.boardResume", "shell.title.boardResumeNote", true)
      : way("bwrdd", "shell.title.board", "shell.title.boardNote", true),
    v.turnsSaved
      ? way("yfory", "shell.title.turnsResume", "shell.title.savedNote")
      : way("yfory", "shell.title.turns", "shell.title.turnsNote"),
    ...look,
  ];
}
