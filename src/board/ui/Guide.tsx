/**
 * The first-minute guide (v2-board.md 11.1): one short paper note at a time, beside the thing it
 * describes. Each is moved on by doing the thing: click a council, open its build menu, build.
 * Which note shows, and when, is in ./clock/guide.ts: a note only talks about what is on screen
 * (playtest 8, should fix 4). Pause and speed are taught by the clock (./clock/Clock.tsx), so a
 * player who skips the guide still meets them. The last note, after the first build, points at Start time. "Got it" and "Skip the guide" on every note; once
 * done or skipped, the guide never shows again in this browser.
 */
import { createEffect, createMemo, Show, type JSX } from "solid-js";
import { t } from "./lang";
import { TabButton } from "../../ui/parts";
import { GUIDE_DONE, GUIDE_NOTES, guideAfter, guideGotIt, guideNote, guideWalks, type GuideCtx, type GuideNote } from "./clock/guide";
import { useGame, type Game } from "./game";
import { behindCouncil } from "./nextWords";
import { councilName } from "./words";

function Note(props: { note: GuideNote; index: number; onGotIt: () => void; onSkip: () => void }): JSX.Element {
  const game = useGame();
  // the map note names the council furthest behind, top of the list, so the first click is plain
  const council = () => { const s = game.state(); return s ? councilName(game.model, behindCouncil(game.model, s)) : ""; };
  return (
    <aside class={`bw-note sheet bw-note-${props.note}`} role="note" aria-label={t("boardui.guide.aria", { n: props.index + 1 })} data-testid="bw-guide" data-note={props.note}>
      <p class="small bw-note-n">{t("boardui.guide.count", { n: props.index + 1, of: GUIDE_NOTES.length })}</p>
      <p class="story-small">{t(`boardclock.guide.${props.note}`, { council: council() })}</p>
      <div class="bw-note-row">
        <TabButton onClick={() => props.onGotIt()}>{t("boardui.guide.ok")}</TabButton>
        <button type="button" class="inklink bw-note-skip small" onClick={() => props.onSkip()}>{t("boardui.guide.skip")}</button>
      </div>
    </aside>
  );
}

/** What the guide reads from the board: what is open, and whether the player has built. */
function guideCtx(game: Game): GuideCtx {
  const shown = game.clock.shown();
  return {
    selected: game.selected() !== null,
    buildOpen: shown.includes("build"),
    // the clock's own lesson on pause and speed is a help note too: one at a time
    otherOpen: shown.some((o) => o !== "build") || game.clock.lessonShows(),
    built: !!game.state()?.log.some((e) => e.action.kind === "build"),
    started: game.clock.started(),
  };
}

const onBoard = (game: Game): boolean => game.screen() === "board" && game.state()?.phase === "play";

/** The guide note showing now, or null. */
const noteNow = (game: Game): ReturnType<typeof guideNote> => (onBoard(game) ? guideNote(game.guide(), guideCtx(game)) : null);

/** True while the guide walks the first build or a note is up. The needs-you outline reads it (clock/NeedsYou.tsx): no outline on Start time till the first build, then Start time is the one next step. */
// a note on screen says what to do, so no outline beside it either (cold playtest 11, must fix 2)
export const guideNow = (game: Game): boolean => onBoard(game) && (guideWalks(game.guide(), guideCtx(game)) || noteNow(game) !== null);

export function Guide(): JSX.Element {
  const game = useGame();
  // each doing note moves on when the player does what it asks
  createEffect(() => {
    const n = game.guide();
    const next = guideAfter(n, guideCtx(game));
    if (next !== n) game.guideTo(next);
  });
  const current = createMemo(() => noteNow(game));
  return (
    <Show when={current()} keyed>
      {(c) => <Note note={c.note} index={c.index} onGotIt={() => game.guideTo(guideGotIt(c.index))} onSkip={() => game.guideTo(GUIDE_DONE)} />}
    </Show>
  );
}
