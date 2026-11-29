/**
 * What you did best, under the result (didBest.ts has the working): three lines from the game's own
 * record. A line about one council is a button that rings it on the Then and now maps below.
 * `on:click`, not `onClick`: a delegated handler touches `window` on import, and record.test.ts
 * imports Verdict (and so this) without a DOM.
 */
import { For, Show, type JSX } from "solid-js";
import { t } from "../lang";
import type { BoardModel, BoardState, CouncilCode, Frame } from "../../engine/api";
import { councilList, councilName, listOf, measureName, num, projectName, tx } from "../words";
import { bestOf, type Kept } from "./didBest";
import { shareShown, sharesShown } from "./record";

interface Line { text: string; council: CouncilCode | null }

function keptLine(model: BoardModel, k: Kept): Line {
  switch (k.kind) {
    case "calledOff": return { council: k.line.councils[0] ?? null, text: t("boardend.best.calledOff", {
      year: k.line.year, event: tx(model.events.find((e) => e.id === k.line.event)?.name ?? k.line.event),
      councils: councilList(model, k.line.councils), projects: listOf(k.line.projects.map((p) => projectName(model, p))),
    }) };
    case "deal": return { council: k.line.council, text: t("boardend.best.deal", { year: k.line.year, council: councilName(model, k.line.council), measure: measureName(model, k.line.measure) }) };
    case "promise": return { council: null, text: t("boardend.best.promise", { year: k.promise.byYear }) };
    case "nearElection": return { council: null, text: t("boardend.best.nearElection", { year: k.year, share: shareShown(model, k.share, "lost"), win: sharesShown(model).win }) };
    case "promiseMissed": return { council: null, text: t("boardend.best.promiseMissed", { year: k.promise.byYear }) };
  }
}

export function Best(props: { model: BoardModel; state: BoardState; frames: Frame[]; onCouncil: (c: CouncilCode) => void }): JSX.Element {
  const model = props.model;
  const b = bestOf(model, props.state, props.frames);
  const lines: Line[] = [];
  if (b.lifted) {
    const l = b.lifted, vars = { council: councilName(model, l.council), from: num(l.from), to: num(l.to) };
    const key = l.to > l.from ? "boardend.best.lifted" : "boardend.best.heldCouncil";
    lines.push({ council: l.council, text: l.project ? t(key, { ...vars, project: projectName(model, l.project) }) : t(`${key}Alone`, vars) });
  }
  if (b.rose) {
    lines.push({ council: null, text: t(b.rose.to > b.rose.from ? "boardend.best.rose" : "boardend.best.held", {
      measure: measureName(model, b.rose.measure), region: tx(model.game.region), from: num(b.rose.from), to: num(b.rose.to),
    }) });
  }
  if (b.kept) lines.push(keptLine(model, b.kept));
  return (
    <Show when={lines.length}>
      <div class="be-best" data-testid="be-best">
        <h2 class="t-3">{t("boardend.best.title")}</h2>
        <ul class="be-best-list">
          <For each={lines}>
            {(l) => (
              <li>
                <Show when={l.council} fallback={l.text}>
                  <button type="button" class="be-best-link" title={t("boardend.best.show", { council: councilName(model, l.council!) })} on:click={() => props.onCouncil(l.council!)}>{l.text}</button>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </div>
    </Show>
  );
}
