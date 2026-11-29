/**
 * The right panel when no council is selected: the region's councils from furthest behind to
 * furthest ahead, who backs you, and what is on its way. Every row opens that council. With the
 * map zoomed to a group (All Wales), the panel is that group's: its name, its councils, and a way
 * back to the whole board. The order holds still while time runs, so a click lands on the row it
 * aimed at (`leagueOrder`); it re-sorts when the clock stops, is held, or the list changes.
 */
import { createMemo, For, Show, type JSX } from "solid-js";
import { lang, Pair, t, tn } from "./lang";
import { TabButton } from "../../ui/parts";
import type { ProjectState } from "../engine/api";
import { useGame } from "./game";
import { groupsOf } from "./groups";
import { leagueOrder } from "./holdStill";
import { backsAtOf, councilMean } from "./mapLinks";
import { backingShown, councilName, num, projectName, tx, whenWords } from "./words";

export function RegionPanel(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const s = () => game.state()!;
  /** The group the map is zoomed to, if any. */
  const group = () => groupsOf(model).find((g) => g.id === game.focusGroup()) ?? null;
  // reads the state only when it sorts, so a running clock does not re-run it each step
  const rows = createMemo<string[]>((last) => leagueOrder(group()?.councils ?? model.game.councils, (c) => councilMean(s(), c), game.clock.running(), last));
  const coming = () => s().projects.filter((p) => p.status === "building");
  const working = () => s().projects.filter((p) => p.status !== "building").length;
  const site = (p: ProjectState) => councilName(model, p.site.council ?? model.links.find((l) => l.id === p.site.link)?.from);
  return (
    <aside class="bw-council bw-region sheet" aria-labelledby="bw-region-name" data-testid="bw-region">
      <header class="bw-council-head">
        <Pair single={lang() === "cy"} text={group()?.name ?? model.game.region} as="h2" class="t-1" id="bw-region-name" />
      </header>
      <Show when={group()} fallback={<p class="story-small bw-region-ask">{t("boardui.region.ask")}</p>}>
        <p class="story-small bw-region-ask">{t("boardui.region.groupAsk")}</p>
        <TabButton class="bw-region-back" onClick={() => game.setFocusGroup(null)} data-testid="bw-group-back">{t("boardui.groups.back", { region: tx(model.game.region) })}</TabButton>
      </Show>
      <div class="bw-council-scroll">
        <ol class="bw-league" aria-label={t("boardui.region.leagueAria")}>
          <For each={rows()}>
            {(code, i) => (
              <li>
                <button type="button" class="bw-league-row" onClick={() => game.setSelected(code)}>
                  <span class="bw-league-n data small">{i() + 1}</span>
                  <span class="bw-league-name">{councilName(model, code)}</span>
                  <span class="bw-league-mean data small">{t("boardui.region.mean", { n: num(councilMean(s(), code)) })}</span>
                  <span class="bw-league-backs small" classList={{ yes: (s().councils[code]?.backing ?? 0) >= backsAtOf(model) }}>
                    {t((s().councils[code]?.backing ?? 0) >= backsAtOf(model) ? "boardui.region.backsN" : "boardui.region.backsNotN", { n: num(backingShown(s().councils[code]?.backing ?? 0)) })}
                  </span>
                </button>
              </li>
            )}
          </For>
        </ol>
        <p class="small">{t("boardui.region.leagueNote", { at: num(backsAtOf(model)) })}</p>
        <section class="bw-sec">
          <h3 class="label">{t("boardui.region.coming")}</h3>
          {/* "yet" read wrong with twenty projects working (playtest 9, should-fix 9) */}
          <Show when={coming().length} fallback={<p class="small">{working() ? `${t("boardui.region.nothingNow")} ${tn("boardui.region.working", working())}` : t("boardui.region.nothingComing")}</p>}>
            <ul class="bw-here">
              <For each={coming()}>
                {(p) => (
                  <li>
                    <span>{projectName(model, p.project)}</span>
                    <span class="small">{t("boardui.region.where", { place: site(p), when: whenWords(model, p.readyStep + 1) })}</span>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </section>
      </div>
      <footer class="bw-council-foot">
        <TabButton onClick={() => game.setSheet("tree")} data-testid="bw-tree-open">{t("boardui.tree.open")}</TabButton>
        <TabButton onClick={() => game.setSheet("laws")}>{t("boardui.laws.open")}</TabButton>
      </footer>
    </aside>
  );
}
