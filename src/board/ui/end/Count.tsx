/**
 * The count (16.5.3 item 7), folded shut until opened: how the result is worked out, what doing
 * nothing means, the places visited, and how many of the endings this browser has found. The
 * result itself is at the top of the screen (Verdict.tsx, playtest 8 must-fix 1).
 *
 * Cold playtest 11, must fix 13: it shows the working, from the figures at the top of the screen:
 * Left for 2050 less 2026, Left for 2050 less doing nothing, and the lines (rule G1) that turn a
 * gap into "a little", "plainly" or "much".
 */
import { For, Show, type JSX } from "solid-js";
import { formatNum, t } from "../lang";
import type { BoardModel, Ending } from "../../engine/api";
import { tx } from "../words";
import { bandLinesOf, signedTenth, tenthText, tenths } from "../clock/headway";

export function Count(props: { model: BoardModel; ending: Ending; found: string[]; changed?: boolean }): JSX.Element {
  const placeName = (id: string) => tx(props.model.places.find((p) => p.id === id)?.name ?? id);
  return (
    <section class="be-count" aria-labelledby="be-count-title" data-testid="be-count">
      <details class="be-count-fold">
        <summary class="t-3" id="be-count-title" data-testid="be-count-open">{t("boardend.count.title")}</summary>
        <div class="be-count-body">
          <p class="small">{t("boardend.count.rule")}</p>
          <Working ending={props.ending} lines={bandLinesOf(props.model)} />
          <p class="small">{t("boardend.count.autopilotNote")}</p>
          <Show when={props.ending.visits.length}>
            <h3 class="t-3">{t("boardend.count.visits")}</h3>
            <ul class="small">
              <For each={props.ending.visits}>{(v) => <li>{t("boardend.count.visit", { place: placeName(v.place), grade: t(`boardend.grade.${v.grade}`) })}</li>}</For>
            </ul>
          </Show>
          <p class="small" data-testid="be-found">{t(props.changed ? "boardend.count.foundChanged" : "boardend.count.found", { ending: tx(props.ending.name), n: props.found.length, total: props.model.endings.length })}</p>
          <p class="small be-honest">{t("boardend.count.honest")}</p>
        </div>
      </details>
    </section>
  );
}

/** The sums behind the verdict, each from two figures shown to a tenth, so the working adds up on screen. */
function Working(props: { ending: Ending; lines: ReturnType<typeof bandLinesOf> }): JSX.Element {
  const s = props.ending.scores;
  const left = tenthText(s.result), start = tenthText(s.start), nothing = tenthText(props.ending.autopilot.result);
  const less = (a: number, b: number) => signedTenth(tenths(a) - tenths(b));
  const n = (x: number) => formatNum(x);
  return (
    <ul class="small be-working" data-testid="be-working">
      <li>{t("boardend.count.workStart", { left, start, d: less(s.result, s.start) })}</li>
      <li>{t("boardend.count.workNothing", { left, nothing, d: less(s.result, props.ending.autopilot.result) })}</li>
      <li>{t("boardend.count.workBands", { little: n(props.lines.little), some: n(props.lines.some), much: n(props.lines.much), muchBetter: n(props.lines.muchBetter) })}</li>
    </ul>
  );
}
