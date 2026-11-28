/**
 * Your record by group, on a board with map groups (All Wales): one row a group, "North West: 2 of
 * 3 councils back you", and how it stood in 2026 and 2050, each opening on its councils. Five rows,
 * never 22 (docs/design/v3-wales.md section 2). Nothing on a board without groups.
 */
import { For, Show, type JSX } from "solid-js";
import { t } from "../lang";
import type { BoardModel, CouncilCode, Frame } from "../../engine/api";
import { councilName, outOf10, signed, tx } from "../words";
import { backingByGroup, groupsAtEnd } from "./groups";

/** "North West 2 of 3, North East 3 of 3, ...": one election's backers by group, or "" without groups. */
export function byGroupLine(model: BoardModel, backers: readonly CouncilCode[]): string {
  const lines = backingByGroup(model, backers);
  return lines.length ? t("boardend.record.byGroup", { list: lines.map((l) => t("boardend.record.groupCount", { group: tx(l.name), n: l.n, of: l.of })).join(", ") }) : "";
}

export function GroupRecord(props: { model: BoardModel; first: Frame; last: Frame; backers: CouncilCode[] }): JSX.Element {
  const rows = () => groupsAtEnd(props.model, props.first, props.last, props.backers);
  return (
    <Show when={rows().length}>
      <div class="be-record-row">
        <dt class="label">{t("boardend.record.groups")}</dt>
        <dd class="story-small">
          <ul class="be-record-list be-groups" data-testid="be-record-groups">
            <For each={rows()}>
              {(g) => (
                <li data-group={g.id}>
                  <details class="be-group">
                    <summary>
                      <span class="strong">{tx(g.name)}</span>{": "}
                      {t("boardend.record.group", { n: g.backing, of: g.of, from: outOf10(g.from, false), to: outOf10(g.to), d: signed(g.delta) })}
                    </summary>
                    <ul class="small be-group-councils">
                      <For each={g.councils}>
                        {(c) => <li>{t("boardend.record.groupCouncil", { council: councilName(props.model, c.code), from: outOf10(c.from, false), to: outOf10(c.to), d: signed(c.delta) })}</li>}
                      </For>
                    </ul>
                    <p class="small">{t("boardend.record.groupLowest", { council: councilName(props.model, g.lowest) })}</p>
                  </details>
                </li>
              )}
            </For>
          </ul>
          <p class="small">{t("boardend.record.groupsNote")}</p>
        </dd>
      </div>
    </Show>
  );
}
