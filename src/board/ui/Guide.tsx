/**
 * The first-minute guide (v2-board.md 11.1): one short paper note at a time, pinned beside the
 * thing it describes. The first two are read: what you are trying to do and what the two scores
 * mean, each pinned under its score on the top strip. The rest are moved on by doing the thing:
 * click a council, open its build menu, build. Which note shows, and when, is in ./clock/guide.ts:
 * a note only talks about what is on screen (playtest 8, should fix 4). Pause and speed are taught
 * by the clock (./clock/Clock.tsx), so a player who skips the guide still meets them. "Got it" and
 * "Skip the guide" on every note; once done or skipped, the guide never shows again in this browser.
 */
import { createEffect, createMemo, onCleanup, onMount, Show, type JSX } from "solid-js";
import { t } from "./lang";
import { TabButton } from "../../ui/parts";
import { GUIDE_ANCHOR, GUIDE_DONE, GUIDE_NOTES, guideAfter, guideGotIt, guideNote, type GuideCtx, type GuideNote } from "./clock/guide";
import { useGame, type Game } from "./game";

/** Put a note under the top strip item `testid`, clear of the panel on the right, its pin pointing at the item. */
function pinUnder(el: HTMLElement, testid: string): void {
  const anchor = document.querySelector(`[data-testid="${testid}"]`);
  const box = (el.offsetParent ?? el.parentElement)?.getBoundingClientRect();
  if (!anchor || !box) return;
  const a = anchor.getBoundingClientRect();
  const right = document.querySelector(".bw-right")?.getBoundingClientRect().left ?? box.right;
  const left = Math.max(8, Math.min(a.left - box.left, right - box.left - el.offsetWidth - 12));
  el.style.left = `${left}px`;
  el.style.setProperty("--pin-x", `${Math.max(12, Math.min(el.offsetWidth - 24, a.left - box.left - left + 24))}px`);
}

function Note(props: { note: GuideNote; index: number; onGotIt: () => void; onSkip: () => void }): JSX.Element {
  let el!: HTMLElement;
  const anchor = GUIDE_ANCHOR[props.note];
  onMount(() => {
    if (!anchor) return;
    const place = () => pinUnder(el, anchor);
    place();
    window.addEventListener("resize", place);
    onCleanup(() => window.removeEventListener("resize", place));
  });
  return (
    <aside ref={el} class={`bw-note sheet bw-note-${props.note}`} role="note" aria-label={t("boardui.guide.aria", { n: props.index + 1 })} data-testid="bw-guide" data-note={props.note}>
      <p class="small bw-note-n">{t("boardui.guide.count", { n: props.index + 1, of: GUIDE_NOTES.length })}</p>
      <p class="story-small">{t(`boardclock.guide.${props.note}`)}</p>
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
  };
}

/** The guide note showing now, or null. The needs-you outline reads it too (clock/NeedsYou.tsx): no outline on Play while a note says what to do. */
export const guideNow = (game: Game): ReturnType<typeof guideNote> =>
  game.screen() === "board" && game.state()?.phase === "play" ? guideNote(game.guide(), guideCtx(game)) : null;

export function Guide(): JSX.Element {
  const game = useGame();
  // each doing note moves on when the player does what it asks
  createEffect(() => {
    const n = game.guide();
    const next = guideAfter(n, guideCtx(game));
    if (next !== n) game.guideTo(next);
  });
  const current = createMemo(() => guideNow(game));
  return (
    <Show when={current()} keyed>
      {(c) => <Note note={c.note} index={c.index} onGotIt={() => game.guideTo(guideGotIt(c.index))} onSkip={() => game.guideTo(GUIDE_DONE)} />}
    </Show>
  );
}
