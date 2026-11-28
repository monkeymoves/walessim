// "Change this parameter": a slate knob on a ruled paper scale with tick marks and tabular
// figures. A changed value carries the player's cobalt stitch beneath and a "Put back" tab.
// One slider for both games: each change goes to the store it is given (the game in four-year
// turns by default, the board's from its rule pages), and that game shows its changed rules badge.
import { createUniqueId, For, Show, type JSX } from "solid-js";
import { formatNum, pick, t, hasKey } from "../../i18n";
import type { Param, Text } from "../../model/schema";
import { TabButton } from "../parts";
import { decimalsFor, stepFor } from "./names";
import { v1Rules, type DialParam, type OverrideStore } from "./overrides";

/** A parameter as the slider reads it: v1's `Param` and a board rule's parameter both fit. */
export type SliderParam = DialParam & { unit?: Text | string; placeholder?: boolean };

export function ParamSlider(props: { ruleId: string; name: string; param: SliderParam; store?: OverrideStore; label?: string }): JSX.Element {
  const id = createUniqueId();
  const store = () => props.store ?? v1Rules;
  const key = () => `${props.ruleId}.${props.name}`;
  const p = () => props.param;
  const lo = () => Math.min(p().min, p().max);
  const hi = () => Math.max(p().min, p().max);
  /** A dial only where the value can move: adjustable, with a range. */
  const dial = () => p().adjustable !== false && hi() > lo();
  const dp = () => decimalsFor(lo(), hi());
  const value = () => store().overrides()[key()] ?? p().default;
  const changed = () => key() in store().overrides();
  // a number with no range ("Fixed at 5") reads as itself, not padded to the decimals of a scale
  const f = (v: number) => (hi() > lo() ? formatNum(v, { minimumFractionDigits: dp(), maximumFractionDigits: dp() }) : formatNum(v, { maximumFractionDigits: 3 }));
  const pos = (v: number) => (hi() > lo() ? ((v - lo()) / (hi() - lo())) * 100 : 50);
  const label = () => props.label ?? (hasKey(`book.param.${props.name}`) ? t(`book.param.${props.name}`) : props.name);
  return (
    <div class="param" classList={{ changed: changed(), fixed: !dial() }} data-testid={`param-${key()}`}>
      <div class="param-head">
        <label class="label" for={id}>{label()}</label>
        <span class="small">{pick(p().unit)}</span>
        <span class="param-value data" aria-hidden="true">{f(value())}</span>
      </div>
      <Show
        when={dial()}
        fallback={<p class="small param-fixed">{t("book.slider.fixed", { v: f(p().default) })}</p>}
      >
        <div class="scale" style={{ "--d": `${pos(p().default)}%` }}>
          <input
            id={id}
            type="range"
            min={lo()}
            max={hi()}
            step={stepFor(lo(), hi())}
            value={value()}
            aria-valuetext={t("book.slider.valuetext", { v: f(value()), unit: pick(p().unit), d: f(p().default) })}
            onInput={(e) => store().setOverride(key(), Number(e.currentTarget.value), p().default)}
          />
          <i class="scale-default" aria-hidden="true" />
        </div>
        <div class="scale-figures small data" aria-hidden="true">
          <span>{f(lo())}</span>
          <span class="scale-def">{t("book.slider.default", { v: f(p().default) })}</span>
          <span>{f(hi())}</span>
        </div>
        <Show when={changed()}>
          <div class="param-changed">
            <span class="stitchline" aria-hidden="true" />
            <span class="small">{t("book.slider.changed", { v: f(p().default) })}</span>
            <TabButton onClick={() => store().clearOverride(key())}>{t("book.slider.putBack")}</TabButton>
          </div>
        </Show>
        <Show when={p().placeholder}>
          <p class="small param-note">{t("book.slider.placeholder")}</p>
        </Show>
      </Show>
    </div>
  );
}

/** Small read-only list of a rule's parameters for tables. */
export function ParamList(props: { params: Record<string, Param> }): JSX.Element {
  return (
    <For each={Object.entries(props.params)}>
      {([n, p]) => (
        <span class="paramchip small data">
          {hasKey(`book.param.${n}`) ? t(`book.param.${n}`) : n} {formatNum(p.default, { maximumFractionDigits: 3 })}
        </span>
      )}
    </For>
  );
}
