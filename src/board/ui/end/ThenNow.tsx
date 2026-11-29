/**
 * Then and now (16.5.3 item 4): two small maps side by side, 2026 from real figures and 2050 as a
 * game estimate, on one colour scale, with a picker for what they are coloured by. The three
 * councils that changed most are named beside them, with the change in words. On a board with map
 * groups (All Wales) the same picker reads by group, each group opening on its councils.
 */
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { formatNum, t } from "../lang";
import type { BoardModel, CouncilCode, Frame } from "../../engine/api";
import { councilName, measureName, outOf10, tx } from "../words";
import { groupsAtEnd } from "./groups";
import { MiniMap } from "./MiniMap";

/** A change at one decimal, always shown ("+2.0" beside "+3.1", never "+2"). */
const signed1 = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return (r > 0 ? "+" : r < 0 ? "\u2212" : "") + formatNum(Math.abs(r), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
};
import { changes, END_LENSES, scaleOf, valuesOf, type EndLens } from "./view";
import { MeasureInk } from "../Tinted";
import { isMeasure } from "../measureColours";

export function lensName(model: BoardModel, by: EndLens): string {
  if (by === "all") return t("boardend.lens.all");
  if (by === "young") return t("boardend.lens.young");
  return measureName(model, by);
}

export function lensValue(by: EndLens, v: number, about: boolean): string {
  if (by === "young") return t("boardend.lens.youngValue", { n: formatNum(v, { maximumFractionDigits: 1 }) });
  return outOf10(v, about);
}

/** `focus`: a council picked under What you did best, ringed on both maps beside the three most changed. */
export function ThenNow(props: { model: BoardModel; frames: Frame[]; mostChanged: CouncilCode[]; focus?: CouncilCode | null }): JSX.Element {
  const model = props.model;
  const [by, setBy] = createSignal<EndLens>("all");
  const first = () => props.frames[0]!;
  const last = () => props.frames[props.frames.length - 1]!;
  const scale = createMemo(() => scaleOf(model, [first(), last()], by()));
  const rows = createMemo(() => {
    const all = changes(model, first(), last(), by());
    // the engine's three most changed (over all six measures) lead when the picker is on "all"
    if (by() === "all" && props.mostChanged.length) {
      return props.mostChanged.map((c) => all.find((r) => r.code === c)).filter((r): r is (typeof all)[number] => !!r).slice(0, 3);
    }
    return all.slice(0, 3);
  });
  const ringed = () => [...rows().map((r) => r.code), ...(props.focus ? [props.focus] : [])];
  return (
    <section class="be-thennow" aria-labelledby="be-thennow-title" data-testid="be-thennow">
      <h2 class="t-2" id="be-thennow-title">{t("boardend.thenNow.title")}</h2>
      <div class="be-lenses" role="radiogroup" aria-label={t("boardend.thenNow.by")}>
        <For each={END_LENSES}>
          {(l) => (
            <button type="button" role="radio" class="be-lens" classList={{ "m-ink": isMeasure(l) }} data-measure={isMeasure(l) ? l : undefined} aria-checked={by() === l} onClick={() => setBy(l)}>
              {lensName(model, l)}
            </button>
          )}
        </For>
      </div>
      <div class="be-pair">
        <figure class="be-pair-map">
          <MiniMap
            model={model} frame={first()} values={valuesOf(model, first(), by())} scale={scale()} ringed={ringed()}
            label={t("boardend.thenNow.thenAria", { region: tx(model.game.region), by: lensName(model, by()) })} valueText={(_c, v) => lensValue(by(), v, false)}
          />
          <figcaption class="small"><span class="strong">{model.game.first_year}</span> {t("boardend.thenNow.real")}</figcaption>
        </figure>
        <figure class="be-pair-map">
          <MiniMap
            model={model} frame={last()} values={valuesOf(model, last(), by())} scale={scale()} ringed={ringed()} showProjects
            label={t("boardend.thenNow.nowAria", { region: tx(model.game.region), by: lensName(model, by()) })} valueText={(_c, v) => lensValue(by(), v, true)}
          />
          <figcaption class="small"><span class="strong">{model.game.end_year}</span> {t("boardend.thenNow.estimate")}</figcaption>
        </figure>
      </div>
      <h3 class="t-3">{t("boardend.thenNow.most")}</h3>
      <ol class="be-most">
        <For each={rows()}>
          {(r) => (
            <li>
              <span class="strong">{councilName(model, r.code)}</span>{" "}
              <MeasureInk measure={by()} class="small">{t("boardend.thenNow.change", { from: lensValue(by(), r.from, false), to: lensValue(by(), r.to, true), d: signed1(r.delta) })}</MeasureInk>
            </li>
          )}
        </For>
      </ol>
      <ByGroup model={model} first={first()} last={last()} by={by()} />
      <p class="small be-honest">{t("boardend.thenNow.note")}</p>
    </section>
  );
}

/** Then and now by group, on the picker's lens: a row a group, its councils one click down. */
function ByGroup(props: { model: BoardModel; first: Frame; last: Frame; by: EndLens }): JSX.Element {
  const rows = createMemo(() => groupsAtEnd(props.model, props.first, props.last, [], props.by));
  const change = (from: number, to: number, d: number) => t("boardend.thenNow.change", { from: lensValue(props.by, from, false), to: lensValue(props.by, to, true), d: signed1(d) });
  return (
    <Show when={rows().length}>
      <h3 class="t-3">{t("boardend.thenNow.groups")}</h3>
      <ul class="be-thennow-groups" data-testid="be-thennow-groups">
        <For each={rows()}>
          {(g) => (
            <li data-group={g.id}>
              <details class="be-group">
                <summary><span class="strong">{tx(g.name)}</span>{" "}<MeasureInk measure={props.by} class="small">{change(g.from, g.to, g.delta)}</MeasureInk></summary>
                <ul class="small be-group-councils">
                  <For each={g.councils}>{(c) => <li>{councilName(props.model, c.code)}: <MeasureInk measure={props.by}>{change(c.from, c.to, c.delta)}</MeasureInk></li>}</For>
                </ul>
              </details>
            </li>
          )}
        </For>
      </ul>
      <p class="small">{t("boardend.thenNow.groupsNote")}</p>
    </Show>
  );
}
