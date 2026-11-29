/**
 * A light place (template T3, docs/design/v2-board.md section 9): one hard choice of two or three
 * options, each with a named gain and a named loss, beside the council drawn close with its towns.
 * No bespoke map data: the outline and towns are the national geography's. The grade is never
 * previewed; the engine judges the choice against the board when it is made.
 */
import { createSignal, For, Show, type JSX } from "solid-js";
import { t } from "../lang";
import { StampButton, TabButton } from "../../../ui/parts";
import type { BoardModel, PlaceDef } from "../../engine/api";
import { branchName, councilName, tx } from "../words";
import { CouncilClose } from "./CouncilClose";
import { PlaceFacts } from "./PlaceFacts";

export function LightPlace(props: { model: BoardModel; place: PlaceDef; onChoose: (id: string) => void; onLeave: () => void }): JSX.Element {
  const [picked, setPicked] = createSignal<string | null>(null);
  const options = () => props.place.options ?? [];
  const chosen = () => options().find((o) => o.id === picked());
  return (
    <div class="bp-light" data-testid="bp-light">
      <CouncilClose code={props.place.council} focus={props.place.name.en} label={t("boardend.place.mapAria", { council: councilName(props.model, props.place.council) })} />
      <div class="bp-light-side">
        <h3 class="t-3" id="bp-options">{t("boardend.place.pickOne")}</h3>
        <div class="bp-options" role="radiogroup" aria-labelledby="bp-options" data-needs="visit">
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
                <Show when={o.branch}><span class="small bp-branch">{t("boardend.place.branch", { branch: branchName(props.model, o.branch!) })}</span></Show>
              </button>
            )}
          </For>
        </div>
        <p class="small">{t("boardend.place.judged")}</p>
        <PlaceFacts place={props.place.id} />
        <div class="bp-actions">
          <StampButton onClick={() => picked() && props.onChoose(picked()!)} why={picked() ? null : t("boardend.place.pickFirst")} data-testid="bp-choose">
            {chosen() ? t("boardend.place.choose", { option: tx(chosen()!.name) }) : t("boardend.place.chooseBlank")}
          </StampButton>
          <TabButton onClick={() => props.onLeave()} data-testid="bp-leave">{t("boardend.place.leave")}</TabButton>
        </div>
        <p class="small">{t("boardend.visit.leaveNote")}</p>
      </div>
    </div>
  );
}
