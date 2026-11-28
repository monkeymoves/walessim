// The board's changed rules in the rule book (#/llyfr/bwrdd/changed): each dial you moved, from its
// starting value to yours, with a link to its rule and a tab to put it back, and one to put them
// all back. Linked from the board's changed rules badge. Only the board's changes: the game in
// four-year turns keeps its own (#/llyfr/changed).
import { For, Show, type JSX } from "solid-js";
import { formatNum, pick, t } from "../../../i18n";
import { TabButton } from "../../parts";
import { BookPage } from "../BookPage";
import { ruleHref, type BModel, type BRule } from "./data";
import { boardRules } from "./overrides";

/** Has a dial on this rule been moved? */
export const ruleChanged = (r: BRule): boolean => Object.keys(r.params ?? {}).some((p) => `${r.id}.${p}` in boardRules.overrides());

const num = (n: number | undefined) => (n === undefined ? "" : formatNum(n, { maximumFractionDigits: 4 }));

export function ChangedPage(props: { m: BModel }): JSX.Element {
  const rows = () => Object.entries(boardRules.overrides()).map(([k, v]) => {
    const dot = k.indexOf(".");
    const rule = props.m.rules.find((r) => r.id === k.slice(0, dot));
    const name = k.slice(dot + 1);
    return { k, v, rule, name, from: rule?.params[name]?.default };
  });
  return (
    <BookPage title={t("boardend.book.changed.title")} folio={0} testid="board-changed-page">
      <Show when={rows().length} fallback={<p class="story">{t("boardend.book.changed.none")}</p>}>
        <p class="story">{t("boardend.book.changed.intro")}</p>
        <table class="ledger ruleledger">
          <tbody>
            <For each={rows()}>
              {(r) => (
                <tr>
                  <th scope="row">
                    <a class="rulelink" href={ruleHref(r.rule?.id ?? "")}>
                      <span class="data ruleid">{r.rule?.id}</span> {r.rule ? pick(r.rule.name) : r.k}: {r.name.replace(/_/g, " ")}
                    </a>
                  </th>
                  <td class="data">{t("book.changed.fromTo", { d: num(r.from), v: num(r.v) })}</td>
                  <td><TabButton onClick={() => boardRules.clearOverride(r.k)}>{t("book.slider.putBack")}</TabButton></td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        <p><TabButton onClick={() => boardRules.resetOverrides()}>{t("shell.modifiedReset")}</TabButton></p>
      </Show>
      <p><a class="inklink small" href="#/llyfr/bwrdd">{t("boardend.book.back")}</a></p>
    </BookPage>
  );
}
