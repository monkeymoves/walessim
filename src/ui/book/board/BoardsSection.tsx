// The boards in the rule book: every board the game can be played on, in picker order, with its
// councils, and its map groups where it has them (All Wales: North West, North East, Mid, South
// West, South East). One rule set serves them all; only the councils and the regional content
// differ (ADR 0009).
import { For, Show, type JSX } from "solid-js";
import { pick, t } from "../../../i18n";
import { boardList, groupsOf, nameOf, type BModel } from "./data";

export function BoardsSection(props: { m: BModel }): JSX.Element {
  const names = (codes: string[]) => codes.map((c) => nameOf(props.m, c)).join(", ");
  return (
    <section class="ruletheme" aria-labelledby="bb-boards" data-testid="board-book-boards">
      <h2 class="t-3" id="bb-boards">{t("boardend.book.boards.title")}</h2>
      <p class="story-small">{t("boardend.book.boards.intro")}</p>
      <table class="ledger ruleledger bb-boards">
        <thead><tr><th scope="col">{t("boardend.book.boards.board")}</th><th scope="col">{t("boardend.book.boards.councils")}</th></tr></thead>
        <tbody>
          <For each={boardList()}>
            {(b) => (
              <tr data-board={b.id}>
                <th scope="row">{pick(b.name)}<span class="small"> {t("boardend.book.boards.count", { n: b.councils.length })}</span></th>
                <td>
                  <Show when={groupsOf(props.m, b).length} fallback={<span class="small">{names(b.councils)}</span>}>
                    <ul class="small" data-testid={`board-book-groups-${b.id}`}>
                      <For each={groupsOf(props.m, b)}>
                        {(g) => <li><span class="strong">{pick(g.name)}</span>: {names(g.councils)}</li>}
                      </For>
                    </ul>
                  </Show>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <Show when={boardList().some((b) => groupsOf(props.m, b).length)}><p class="small">{t("boardend.book.boards.groups")}</p></Show>
    </section>
  );
}
