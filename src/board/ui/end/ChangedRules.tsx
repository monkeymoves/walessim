/**
 * Under the result, when a game was played on changed rules (the rule book's dials): a plain mark
 * saying so, how many numbers changed, and each one from its starting value to the game's, with a
 * link to its rule. Its endings count in a tally of their own (found.ts). Nothing on normal rules.
 */
import { For, Show, type JSX } from "solid-js";
import { t, tn } from "../lang";
import type { BoardModel, BoardState } from "../../engine/api";
import { gameOverrides, ruleChanges } from "../ruleChanges";
import { num, tx } from "../words";

export function ChangedRules(props: { base: BoardModel; state: BoardState }): JSX.Element {
  const changes = () => ruleChanges(props.base, gameOverrides(props.state));
  const ruleName = (id: string) => tx(props.base.rules.find((r) => r.id === id)?.name);
  return (
    <Show when={changes().length}>
      <section class="be-changed" aria-labelledby="be-changed-title" data-testid="be-changed">
        <p class="strong" id="be-changed-title">{t("boardend.changed.title")}</p>
        <p class="small">{tn("boardend.changed.count", changes().length)} {t("boardend.changed.note")}</p>
        <ul class="small be-changed-list">
          <For each={changes()}>
            {(c) => (
              <li data-key={c.key}>
                <a class="inklink" href={`#/llyfr/bwrdd/${encodeURIComponent(c.rule)}`}>
                  {t("boardui.rules.item", { rule: ruleName(c.rule), param: c.param.replace(/_/g, " "), value: num(c.value), usual: num(c.default) })}
                </a>
              </li>
            )}
          </For>
        </ul>
      </section>
    </Show>
  );
}
