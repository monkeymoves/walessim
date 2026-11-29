/**
 * Measure words in their colour (luke-notes.md item 8; tokens.css section 6a). `MeasureInk` wraps
 * a measure's name, figure or change; `Tinted` colours the marked words inside a sentence. The
 * word itself always stays, so colour is never the only cue. A quantity that is not one of the six
 * measures (Backing, young adults) keeps the ink around it.
 */
import { For, type JSX } from "solid-js";
import { isMeasure, tintParts, type Mark } from "./measureColours";

export function MeasureInk(props: { measure: string | null | undefined; class?: string; children: JSX.Element }): JSX.Element {
  return <span class={props.class ? `m-ink ${props.class}` : "m-ink"} data-measure={isMeasure(props.measure) ? props.measure : undefined}>{props.children}</span>;
}

export function Tinted(props: { text: string; marks: readonly Mark[] }): JSX.Element {
  return (
    <For each={tintParts(props.text, props.marks)}>
      {(p) => (p.measure ? <MeasureInk measure={p.measure}>{p.text}</MeasureInk> : p.text)}
    </For>
  );
}
