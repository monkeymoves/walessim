/**
 * The sourced lines a place carries in its own words (placeWords.ts `placeFacts`), and `.honest`
 * last, in italic: what a local would want said, under the choice on every template.
 */
import { For, Show, type JSX } from "solid-js";
import { hasKey, t } from "../lang";
import { placeFacts } from "./placeWords";

export function PlaceFacts(props: { place: string }): JSX.Element {
  const honest = () => `boardend.${props.place}.honest`;
  return (
    <>
      <Show when={placeFacts(props.place).length}>
        <ul class="small bp-facts" data-testid="bp-facts"><For each={placeFacts(props.place)}>{(f) => <li>{f}</li>}</For></ul>
      </Show>
      <Show when={hasKey(honest())}><p class="small be-honest">{t(honest())}</p></Show>
    </>
  );
}
