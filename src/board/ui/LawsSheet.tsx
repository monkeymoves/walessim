/**
 * Laws (v2-board.md section 5.1): Wales wide rules. One change per election term. A law costs
 * backing somewhere, never coins, and the sheet says where, council by council, and how many
 * councils would back you after, before you choose (playtest 9, must-fix 2). The figures come from
 * the engine applying the change to a copy of the board (lawCost.ts).
 *
 * On a board in groups (All Wales) the count before and after is given by group, and each group
 * opens to its councils (v3-wales.md section 2).
 */
import { createMemo, For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "./lang";
import { CloseButton, TabButton } from "../../ui/parts";
import { blockerWords } from "./blockers";
import * as eng from "./engine";
import { useGame } from "./game";
import { groupsOf } from "./groups";
import { lawCost, type LawCost } from "./lawCost";
import { councilName, listOf, num, tx } from "./words";

export function LawsSheet(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const opts = createMemo(() => {
    const s = game.state();
    if (!s) return [];
    try { return eng.options(model, s).filter((o) => o.action.kind === "law"); } catch { return []; }
  });
  const inForce = (id: string) => game.state()?.laws.includes(id) ?? false;
  const groups = groupsOf(model);
  return (
    <div class="bw-laws sheet-held" role="dialog" aria-labelledby="bw-laws-title" data-needs-close="laws">
      <header class="bw-tree-head">
        <h2 class="t-1" id="bw-laws-title">{t("boardui.laws.title")}</h2>
        <p class="small">{t("boardui.laws.note", { n: game.state()?.lawChangesLeft ?? 0 })}</p>
        <CloseButton label={t("boardui.close")} onClick={() => game.setSheet(null)} />
      </header>
      <ul class="bw-laws-list">
        <For each={model.laws}>
          {(law) => {
            const o = () => opts().find((x) => x.action.kind === "law" && x.action.law === law.id);
            const cost = createMemo(() => {
              const s = game.state();
              return s ? lawCost(model, s, law.id, !inForce(law.id)) : null;
            });
            const named = (list: { council: string; delta: number }[]) =>
              listOf(list.map((c) => t("boardui.laws.councilBy", { council: councilName(model, c.council), n: num(Math.abs(c.delta)) })));
            const falls = (only?: string[]) => (cost()?.changes ?? []).filter((c) => c.delta < 0 && (!only || only.includes(c.council)));
            const rises = (only?: string[]) => (cost()?.changes ?? []).filter((c) => c.delta > 0 && (!only || only.includes(c.council)));
            /** Where backing moves, and who stops or starts backing you, in some councils (all of them without `only`). */
            const moves = (c: LawCost, only?: string[]) => {
              const lost = c.lost.filter((x) => !only || only.includes(x)), won = c.won.filter((x) => !only || only.includes(x));
              return (
                <>
                  <Show when={falls(only).length || rises(only).length} fallback={<p>{t("boardui.laws.noBacking")}</p>}>
                    <Show when={falls(only).length}><p class="bw-law-fall">{t("boardui.laws.falls", { list: named(falls(only)) })}</p></Show>
                    <Show when={rises(only).length}><p>{t("boardui.laws.rises", { list: named(rises(only)) })}</p></Show>
                  </Show>
                  <Show when={lost.length}><p class="bw-law-fall"><b>{t("boardui.laws.stops", { list: listOf(lost.map((x) => councilName(model, x))) })}</b></p></Show>
                  <Show when={won.length}><p><b>{t("boardui.laws.starts", { list: listOf(won.map((x) => councilName(model, x))) })}</b></p></Show>
                </>
              );
            };
            return (
              <li class="bw-law">
                <Pair single={lang() === "cy"} text={law.name} class="t-3" />
                <p class="story-small">{tx(law.what)}</p>
                <p class="small bw-catch">{t("boardui.build.catch", { text: tx(law.catch) })}</p>
                <p class="small">{inForce(law.id) ? t("boardui.laws.inForce") : t("boardui.laws.notInForce")}</p>
                <Show when={cost()}>
                  {(c) => (
                    <div class="bw-law-cost small" data-testid="bw-law-cost">
                      <p class="label">{t(inForce(law.id) ? "boardui.laws.ifRepeal" : "boardui.laws.ifPass")}</p>
                      <Show when={groups.length} fallback={moves(c())}>
                        <p>{t("boardui.laws.byGroup")}</p>
                        <ul class="bw-bygroup" data-testid="bw-law-groups">
                          <For each={groups}>
                            {(g) => {
                              const now = () => c().nowBackers.filter((x) => g.councils.includes(x)).length;
                              const after = () => c().afterBackers.filter((x) => g.councils.includes(x)).length;
                              return (
                                <li>
                                  <details>
                                    <summary classList={{ "bw-law-fall": after() < now() }}>{t("boardui.laws.group", { part: tx(g.name), now: now(), after: after() })}</summary>
                                    <div class="bw-bygroup-in">{moves(c(), g.councils)}</div>
                                  </details>
                                </li>
                              );
                            }}
                          </For>
                        </ul>
                      </Show>
                      <p classList={{ "bw-law-fall": c().backersAfter < c().backersNow }}>
                        <b>{t("boardui.laws.backers", { now: c().backersNow, after: c().backersAfter, of: model.game.councils.length })}</b>
                      </p>
                      <Show when={c().resultAfter !== c().resultNow}>
                        <p class="bw-law-fall" data-testid="bw-law-result">{t("boardui.laws.result", { now: t(`boardui.timeline.would.${c().resultNow}`), after: t(`boardui.timeline.would.${c().resultAfter}`) })}</p>
                      </Show>
                    </div>
                  )}
                </Show>
                <Show when={o()}>
                  <TabButton
                    onClick={() => game.act(o()!.action)}
                    why={o()!.allowed ? null : o()!.blockers.map((b) => blockerWords(model, b)).join(" ")}
                  >
                    {inForce(law.id) ? t("boardui.laws.repeal") : t("boardui.laws.pass")}
                  </TabButton>
                </Show>
              </li>
            );
          }}
        </For>
      </ul>
    </div>
  );
}
