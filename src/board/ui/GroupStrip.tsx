/**
 * The group strip by the map (v3-wales.md section 2): on a board with map groups (All Wales), one
 * chip for each part of Wales, so the player watches five things, not 22. Each says whether the part
 * backs you (by its people, ADR 0020) and how many councils do ("2 of 3"), marks the parts furthest
 * behind that the result counts, the measure it is lowest on, the builds under way, and a mark when the thing
 * the clock waits on you for is there. A chip zooms the map to its part; the sea, Escape or the chip again comes
 * back. Nothing shows on a board without groups. Pure figures from ./groups.ts.
 */
import { createMemo, For, Show, type JSX } from "solid-js";
import { t, tn } from "./lang";
import { useGame } from "./game";
import { groupChips } from "./groups";
import { useNeeds } from "./clock/NeedsYou";
import { Tinted } from "./Tinted";
import { changeMarks } from "./measureColours";
import { measureName, num, tx } from "./words";

export function GroupStrip(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const needs = useNeeds();
  // marked only once the outline is drawn, so chip, ring and top strip agree
  const chips = createMemo(() => {
    const s = game.state();
    return s ? groupChips(model, s, needs?.shown() ? needs.target() : null, game.clock.queue()[0]?.stop.council ?? null) : [];
  });
  const toggle = (id: string) => {
    game.setSelected(null);
    game.setFocusGroup(game.focusGroup() === id ? null : id);
  };
  return (
    <Show when={chips().length}>
      <nav class="bw-groups-strip" aria-label={t("boardui.groups.aria")} data-testid="bw-groups">
        <For each={chips()}>
          {(c) => (
            <button
              type="button"
              class="bw-group-chip"
              classList={{ focused: game.focusGroup() === c.group.id, waiting: c.waiting }}
              aria-pressed={game.focusGroup() === c.group.id}
              /* named by its visible words (axe: label-content-name-mismatch); the strip's own label says a chip zooms in */
              title={c.waiting ? t("boardui.groups.waitingTip") : undefined}
              onClick={() => toggle(c.group.id)}
              data-testid={`bw-group-${c.group.id}`}
            >
              <span class="bw-group-head">
                <b class="bw-group-name">{tx(c.group.name)}</b>
                <Show when={c.waiting}><span class="bw-group-wait small" data-testid={`bw-group-wait-${c.group.id}`}>{t("boardui.groups.waiting")}</span></Show>
                <Show when={!c.waiting && c.behind}><span class="bw-group-behind small" data-testid={`bw-group-behind-${c.group.id}`}>{t("boardui.groups.behind")}</span></Show>
              </span>
              <span class="bw-group-row small">
                <span class="bw-group-backs" classList={{ backs: c.backs }} data-testid={`bw-group-backs-${c.group.id}`}>{t(c.backs ? "boardui.groups.backs" : "boardui.groups.notBacks", { n: c.backing, of: c.of })}</span>
                <Show when={c.building}><span class="bw-group-build">{tn("boardui.groups.building", c.building)}</span></Show>
              </span>
              <span class="small bw-group-low" data-measure={c.lowest.measure}>
                <i class="bw-group-yarn" aria-hidden="true" />
                {/* one line of words beside the yarn, the figure labelled "of 10" where it sits (cold playtest 11, should fix 4) */}
                <span><Tinted text={t("boardui.groups.lowest", { measure: measureName(model, c.lowest.measure), value: num(c.lowest.value) })} marks={changeMarks(model, c.lowest.measure)} /></span>
              </span>
            </button>
          )}
        </For>
      </nav>
    </Show>
  );
}
