/**
 * A light place (template T3, docs/design/v2-board.md section 9): one hard choice of two or three
 * options, each with a named gain and a named loss, beside the council drawn close with its towns.
 * No bespoke map data: the outline and towns are the national geography's. Each option says how it
 * can go, from its grade rules in the place data (visitWords.ts `oddsLines`); the engine judges the
 * choice against the board when it is made.
 */
import { createSignal, For, Show, type JSX } from "solid-js";
import { t } from "../lang";
import type { BoardModel, PlaceDef } from "../../engine/api";
import { branchName, councilName, tx } from "../words";
import { ChooseFoot, choicesNeed } from "./ChooseFoot";
import { CouncilClose } from "./CouncilClose";
import { PlaceFacts } from "./PlaceFacts";
import { oddsLines } from "./visitWords";

export function LightPlace(props: { model: BoardModel; place: PlaceDef; onChoose: (id: string) => void; onLeave: () => void }): JSX.Element {
  const [picked, setPicked] = createSignal<string | null>(null);
  const options = () => props.place.options ?? [];
  const chosen = () => options().find((o) => o.id === picked());
  return (
    <div class="bp-light" data-testid="bp-light">
      <CouncilClose code={props.place.council} focus={props.place.name.en} label={t("boardend.place.mapAria", { council: councilName(props.model, props.place.council) })} />
      <div class="bp-light-side">
        <h3 class="t-3" id="bp-options">{t("boardend.place.pickOne")}</h3>
        <div class="bp-options" role="radiogroup" aria-labelledby="bp-options" data-needs={choicesNeed(!!picked())}>
          <For each={options()}>
            {(o) => (
              <button
                type="button"
                role="radio"
                aria-checked={picked() === o.id}
                class="bp-option"
                classList={{ chosen: picked() === o.id }}
                onClick={() => setPicked(o.id)}
                data-testid={`bp-opt-${o.id}`}
              >
                <span class="t-3 bp-option-name">{tx(o.name)}</span>
                <span class="story-small bp-gain"><span class="bp-mark" aria-hidden="true">+</span> <span class="sr-only">{t("boardend.place.gain")}</span>{tx(o.gain)}</span>
                <span class="story-small bp-loss"><span class="bp-mark" aria-hidden="true">−</span> <span class="sr-only">{t("boardend.place.loss")}</span>{tx(o.loss)}</span>
                <span class="small bp-odds" data-testid="bp-odds">{oddsLines(props.model, o).join(" ")}</span>
                <Show when={o.branch}><span class="small bp-branch">{t("boardend.place.branch", { branch: branchName(props.model, o.branch!) })}</span></Show>
              </button>
            )}
          </For>
        </div>
        <PlaceFacts place={props.place.id} />
        <ChooseFoot picked={!!picked()} why={picked() ? null : t("boardend.place.pickFirst")} onChoose={() => picked() && props.onChoose(picked()!)} onLeave={props.onLeave}>
          {chosen() ? t("boardend.place.choose", { option: tx(chosen()!.name) }) : t("boardend.place.chooseBlank")}
        </ChooseFoot>
      </div>
    </div>
  );
}
