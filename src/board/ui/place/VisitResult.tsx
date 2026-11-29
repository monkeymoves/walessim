/**
 * The result of a place visit, the one card the player cannot miss (Luke's notes, item 4): how it
 * went in the game's words for the grade, what it changed with the numbers the engine used, and
 * one plain sentence of why. Words from visitWords.ts, numbers from the engine's `visitResult`.
 * The clock stays held while it is up (the place sheet is a reading, clock/hold.ts), and its Done
 * is the needs-you target (`data-needs="visit"`, clock/needsDom.ts).
 */
import { For, type JSX } from "solid-js";
import { t } from "../lang";
import { StampButton } from "../../../ui/parts";
import type { BoardModel, PlaceDef, VisitResult } from "../../engine/api";
import { tx } from "../words";
import { changedLines, whyLines } from "./visitWords";

export function VisitResultCard(props: { model: BoardModel; place: PlaceDef; result: VisitResult; onDone: () => void }): JSX.Element {
  const grade = () => t(`boardend.grade.${props.result.grade}`);
  return (
    <section class="bp-graded" role="status" aria-labelledby="bp-result-how" data-testid="bp-graded" data-grade={props.result.grade}>
      <div class="bp-result-how">
        <h3 class="label" id="bp-result-how">{t("boardend.visit.head.how")}</h3>
        <p class={`stampmark bp-stamp grade-${props.result.grade}`} data-testid="bp-grade">{grade()}</p>
        <p class="story">{t("boardend.visit.went", { place: tx(props.place.name), grade: grade() })}</p>
      </div>
      <div class="bp-result-part">
        <h3 class="label">{t("boardend.visit.head.why")}</h3>
        <For each={whyLines(props.model, props.result.grade, props.result.because)}>{(line) => <p class="story-small" data-testid="bp-why">{line}</p>}</For>
      </div>
      <div class="bp-result-part">
        <h3 class="label">{t("boardend.visit.head.changed")}</h3>
        <ul class="bp-result-list" data-testid="bp-changed">
          <For each={changedLines(props.model, props.result)}>{(line) => <li class="small">{line}</li>}</For>
        </ul>
      </div>
      <p class="small bp-honest">{t("boardend.place.honest")}</p>
      <StampButton onClick={() => props.onDone()} data-testid="bp-done" data-needs="visit">{t("boardend.place.done")}</StampButton>
    </section>
  );
}
