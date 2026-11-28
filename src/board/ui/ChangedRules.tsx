/**
 * Saying plainly when a game runs on changed rules (the rule book's dials for the board): on the
 * start, before a new game takes them, and in the top strip for the game in play, with each change
 * in its tip. Words only from boardui.json; the changes from ./ruleChanges.ts.
 */
import { For, Show, type JSX } from "solid-js";
import { t, tn } from "./lang";
import { TabButton, Tooltip } from "../../ui/parts";
import { boardRules } from "../../ui/book/board/overrides";
import type { BoardModel } from "../engine/api";
import { ruleChanges, type RuleChange, type RuleOverrides } from "./ruleChanges";
import { listOf, num, tx } from "./words";

/** Where the rule book lists the board's changed rules. */
const CHANGED_HREF = "#/llyfr/bwrdd/changed";

function changeWords(model: BoardModel, c: RuleChange): string {
  const rule = model.rules.find((r) => r.id === c.rule);
  return t("boardui.rules.item", { rule: rule ? tx(rule.name) : c.rule, param: c.param.replace(/_/g, " "), value: num(c.value), usual: num(c.default) });
}

/** On the start: the rules a new game would take, if any differ, with a link to them and a way back. */
export function StartRulesNote(props: { model: BoardModel }): JSX.Element {
  const changes = () => ruleChanges(props.model, boardRules.overrides());
  return (
    <Show when={changes().length}>
      <div class="bw-rules-note warnstrip small" role="status" data-testid="bw-rules-start">
        <p>
          <b>{tn("boardui.rules.startNote", changes().length)}</b>{" "}
          <a class="inklink" href={CHANGED_HREF}>{t("boardui.rules.see")}</a>
        </p>
        <ul class="bw-rules-list">
          <For each={changes()}>{(c) => <li>{changeWords(props.model, c)}</li>}</For>
        </ul>
        <TabButton onClick={() => boardRules.resetOverrides()} data-testid="bw-rules-reset">{t("boardui.rules.reset")}</TabButton>
      </div>
    </Show>
  );
}

/** In the top strip: this game runs on changed rules. The tip lists them. */
export function RulesMark(props: { model: BoardModel; overrides: RuleOverrides }): JSX.Element {
  const changes = () => ruleChanges(props.model, props.overrides);
  return (
    <Show when={changes().length}>
      <Tooltip heading={t("boardui.rules.mark")} content={t("boardui.rules.tip", { list: listOf(changes().map((c) => changeWords(props.model, c))) })}>
        <a class="bw-rules-mark warnstrip small" href={CHANGED_HREF} data-testid="bw-rules-mark">
          <b>{t("boardui.rules.mark")}</b>
          <span>{tn("boardui.rules.count", changes().length)}</span>
        </a>
      </Tooltip>
    </Show>
  );
}
