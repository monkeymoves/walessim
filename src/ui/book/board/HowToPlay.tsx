/**
 * How to play the board, in four short lines: the aim, building, time and the two scores (the
 * run-up card teaches elections a year before the first). One home for these words: the board's start sheet (src/board/ui/StartScreen.tsx) and
 * the rule book's board page (./BoardBook.tsx) both show this list. It sits with the book because
 * the book may not import the board (src/board/boundaries.test.ts); the board may import the book.
 */
import { For, type JSX } from "solid-js";
import { t } from "../../../i18n";

export const HOW_TO_PLAY = ["aim", "build", "time", "scores"] as const;

export function HowToPlay(props: { class?: string }): JSX.Element {
  return (
    <ul class={`bw-how ${props.class ?? ""}`} aria-label={t("boardui.how.title")} data-testid="bw-how">
      <For each={HOW_TO_PLAY}>{(k) => <li><b>{t(`boardui.how.${k}.lead`)}</b> {t(`boardui.how.${k}`)}</li>}</For>
    </ul>
  );
}
