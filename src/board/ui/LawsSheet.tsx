/**
 * Laws (v2-board.md section 5.1): Wales wide rules. One change per election term. A law costs
 * backing somewhere, never coins, and the sheet says where, council by council, and how many
 * councils would back you after, before you choose (playtest 9, must-fix 2). What it gives to the
 * measures is listed from its effects, gains first (lawDoes.ts, Luke's note 10). The figures come from
 * the engine applying the change to a copy of the board (lawCost.ts).
 *
 * On a board in groups (All Wales) the count before and after is given by group, and each group
 * opens to its councils (v3-wales.md section 2). Who stops or starts backing you is named above
 * the groups' counts, never folded inside one, since a group's count can hold while councils swap.
 *
 * The count goes with the share of the people in those councils, now and after, since the people
 * decide the election (cold recheck, new 3). The ask says the same.
 *
 * Pass or Repeal asks once, with the count after, and a way back (cold playtest 11, must fix 3: a
 * law passed by one click cost five councils and an election). The head, with Close, stays put
 * while the list scrolls under it.
 */
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "./lang";
import { CloseButton, StampButton, TabButton } from "../../ui/parts";
import { blockerWords } from "./blockers";
import * as eng from "./engine";
import { useGame } from "./game";
import { groupsOf } from "./groups";
import { flipWords, lawCost, peopleShown, type LawCost } from "./lawCost";
import { lawDoes } from "./lawDoes";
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
  /** The law whose Pass or Repeal is asking "are you sure?", or null. */
  const [asking, setAsking] = createSignal<string | null>(null);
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
            /** The counts and people shares now and after, for the line and the ask alike. */
            const counts = (c: LawCost) => ({
              now: c.backersNow, after: c.backersAfter, of: model.game.councils.length,
              peopleNow: num(peopleShown(model, c.peopleNow, c.resultNow)), peopleAfter: num(peopleShown(model, c.peopleAfter, c.resultAfter)),
            });
            const named = (list: { council: string; delta: number }[]) =>
              listOf(list.map((c) => t("boardui.laws.councilBy", { council: councilName(model, c.council), n: num(Math.abs(c.delta)) })));
            const falls = (only?: string[]) => (cost()?.changes ?? []).filter((c) => c.delta < 0 && (!only || only.includes(c.council)));
            const rises = (only?: string[]) => (cost()?.changes ?? []).filter((c) => c.delta > 0 && (!only || only.includes(c.council)));
            /** Where backing moves, in some councils (all of them without `only`). */
            const moves = (only?: string[]) => (
              <Show when={falls(only).length || rises(only).length} fallback={<p>{t("boardui.laws.noBacking")}</p>}>
                <Show when={falls(only).length}><p class="bw-law-fall">{t("boardui.laws.falls", { list: named(falls(only)) })}</p></Show>
                <Show when={rises(only).length}><p>{t("boardui.laws.rises", { list: named(rises(only)) })}</p></Show>
              </Show>
            );
            return (
              <li class="bw-law">
                <Pair single={lang() === "cy"} text={law.name} class="t-3" />
                <p class="story-small">{tx(law.what)}</p>
                <div class="bw-law-does small" data-testid="bw-law-does">
                  <p class="label">{t("boardui.laws.does")}</p>
                  <ul>
                    <For each={lawDoes(model, law)}>{(l) => <li classList={{ "bw-law-fall": l.down }}>{l.text}</li>}</For>
                  </ul>
                </div>
                <p class="small bw-catch">{t("boardui.build.catch", { text: tx(law.catch) })}</p>
                <p class="small">{inForce(law.id) ? t("boardui.laws.inForce") : t("boardui.laws.notInForce")}</p>
                <Show when={cost()}>
                  {(c) => (
                    <div class="bw-law-cost small" data-testid="bw-law-cost">
                      <p class="label">{t(inForce(law.id) ? "boardui.laws.ifRepeal" : "boardui.laws.ifPass")}</p>
                      <Show when={flipWords(model, c()).stops}>{(w) => <p class="bw-law-fall" data-testid="bw-law-stops"><b>{w()}</b></p>}</Show>
                      <Show when={flipWords(model, c()).starts}>{(w) => <p data-testid="bw-law-starts"><b>{w()}</b></p>}</Show>
                      <Show when={groups.length} fallback={moves()}>
                        <p>{t("boardui.laws.byGroup")}</p>
                        <ul class="bw-bygroup" data-testid="bw-law-groups">
                          <For each={groups}>
                            {(g) => {
                              const now = () => c().nowBackers.filter((x) => g.councils.includes(x)).length;
                              const after = () => c().afterBackers.filter((x) => g.councils.includes(x)).length;
                              return (
                                <li>
                                  <details>
                                    <summary classList={{ "bw-law-fall": c().lost.some((x) => g.councils.includes(x)) }}>{t("boardui.laws.group", { part: tx(g.name), now: now(), after: after() })}</summary>
                                    <div class="bw-bygroup-in">{moves(g.councils)}</div>
                                  </details>
                                </li>
                              );
                            }}
                          </For>
                        </ul>
                      </Show>
                      <p classList={{ "bw-law-fall": c().backersAfter < c().backersNow || c().peopleAfter < c().peopleNow }} data-testid="bw-law-backers">
                        <b>{t("boardui.laws.backers", counts(c()))}</b>
                      </p>
                      <Show when={c().resultAfter !== c().resultNow}>
                        <p class="bw-law-fall" data-testid="bw-law-result">{t("boardui.laws.result", { now: t(`boardui.timeline.would.${c().resultNow}`), after: t(`boardui.timeline.would.${c().resultAfter}`) })}</p>
                      </Show>
                    </div>
                  )}
                </Show>
                <Show when={o()}>
                  <Show when={asking() === law.id && o()!.allowed} fallback={
                    <TabButton
                      onClick={() => setAsking(law.id)}
                      why={o()!.allowed ? null : o()!.blockers.map((b) => blockerWords(model, b)).join(" ")}
                      data-testid="bw-law-act"
                    >
                      {inForce(law.id) ? t("boardui.laws.repeal") : t("boardui.laws.pass")}
                    </TabButton>
                  }>
                    <div class="bw-law-ask" role="group" aria-labelledby={`bw-law-ask-${law.id}`} data-testid="bw-law-ask">
                      <p class="small" id={`bw-law-ask-${law.id}`}>
                        <b>{t(inForce(law.id) ? "boardui.laws.ask.repeal" : "boardui.laws.ask.pass", cost() ? counts(cost()!) : {})}</b>
                      </p>
                      <div class="bw-law-ask-buttons">
                        <StampButton onClick={() => { setAsking(null); game.act(o()!.action); }} data-testid="bw-law-yes">
                          {t(inForce(law.id) ? "boardui.laws.ask.yesRepeal" : "boardui.laws.ask.yesPass")}
                        </StampButton>
                        <TabButton onClick={() => setAsking(null)} data-testid="bw-law-back">{t("boardui.laws.ask.back")}</TabButton>
                      </div>
                    </div>
                  </Show>
                </Show>
              </li>
            );
          }}
        </For>
      </ul>
    </div>
  );
}
