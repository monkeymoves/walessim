/**
 * A warned event, opened from the time line or a warning stop (16.2.6): what is coming, the window
 * it will land in, where, and the projects that call it off where one is working when it is due
 * (luke-notes.md item 3; protectWords.ts). A slate slip, pinned and askew, as the forecast slip of
 * phase 1 was; its content now lives on the time line.
 *
 * Once an event is called off somewhere, the same slip tells the player: what was stopped, where,
 * and by which project (`CalledOffSlip`), opened from a tab at the head of the lane.
 *
 * After cold playtest 9: it sits in the lane between the build menu and the council panel
 * (styles/cards.css `.bw-lane`), so a warning read while building never covers the menu, and it says its
 * window is game time, which moves only while the clock runs.
 */
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "./lang";
import { CloseButton } from "../../ui/parts";
import type { CalledOffView } from "../engine/api";
import { useGame } from "./game";
import { calledOffWords, slipWords } from "./protectWords";
import { councilList, councilName, fill, say, tx, whenWords } from "./words";

/** Called-off slips the player has opened (`event@step`), so their tabs go. Kept for the page's life only. */
const [seenOff, setSeenOff] = createSignal<ReadonlySet<string>>(new Set());
const offKey = (c: CalledOffView): string => `${c.event}@${c.step}`;

export function WarningSlip(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const w = createMemo(() => game.forecast()?.warnings.find((x) => x.event === game.warning()) ?? null);
  const off = createMemo(() => (w() ? null : game.forecast()?.calledOff.find((x) => x.event === game.warning()) ?? null));
  return (
    <>
    <Show when={off()} keyed>{(c) => <CalledOffSlip c={c} />}</Show>
    <Show when={w()}>
      {(x) => (
        <aside class="bw-slip bw-lane bw-warn on-slate" role="dialog" aria-labelledby="bw-warn-title" data-testid="bw-warning" data-needs-close="warning">
          <span class="bw-slip-pin" aria-hidden="true" />
          <CloseButton class="bw-slip-close" label={t("boardui.close")} onClick={() => game.setWarning(null)} />
          <p class="label bw-slip-from">{t("boardui.forecast.window", { from: whenWords(model, x().fromStep), to: whenWords(model, x().toStep) })}</p>
          <p class="small bw-slip-game" data-testid="bw-warning-time">{t("boardclock.warn.gameTime")}</p>
          <Pair single={lang() === "cy"} text={x().name} class="t-2 bw-slip-title" id="bw-warn-title" />
          <p class="bw-slip-say">{say(x().say) || fill(model, tx(model.events.find((e) => e.id === x().event)?.warning), x().councils)}</p>
          <p class="small bw-slip-where">{t("boardui.forecast.where", { list: councilList(model, x().councils) })}</p>
          <Show when={slipWords(model, x()).length}>
            <div class="small bw-slip-ready" data-testid="bw-warning-protect">
              <For each={slipWords(model, x())}>{(line) => <p>{line}</p>}</For>
            </div>
          </Show>
          <Show when={game.forecast()?.future}>
            <p class="small bw-slip-future">{say(game.forecast()!.future)}</p>
          </Show>
        </aside>
      )}
    </Show>
    </>
  );
}

/** An event called off where it was protected: what was stopped, where, by which project, and where it still came. */
function CalledOffSlip(props: { c: CalledOffView }): JSX.Element {
  const game = useGame();
  const model = game.model;
  setSeenOff((s) => new Set([...s, offKey(props.c)]));
  return (
    <aside class="bw-slip bw-lane bw-warn on-slate" role="dialog" aria-labelledby="bw-off-title" data-testid="bw-called-off" data-needs-close="warning">
      <span class="bw-slip-pin" aria-hidden="true" />
      <CloseButton class="bw-slip-close" label={t("boardui.close")} onClick={() => game.setWarning(null)} />
      <p class="label bw-slip-from">{t("boardclock.protect.off.label", { when: whenWords(model, props.c.step) })}</p>
      <Pair single={lang() === "cy"} text={props.c.name} class="t-2 bw-slip-title" id="bw-off-title" />
      <For each={calledOffWords(model, props.c)}>{(line) => <p class="bw-slip-say">{line}</p>}</For>
    </aside>
  );
}

/**
 * Warnings passed by unread (cold playtest 10, should fix 5: "Carry on past all 5 cards" skipped
 * a storm warning): each stays pinned at the head of the lane as a small slate tab until it is
 * opened or its event lands. Drawn only while the lane is free, so it is never under or over a card.
 */
export function UnreadSlips(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const items = createMemo(() => {
    const ws = game.forecast()?.warnings ?? [];
    return game.clock.unread().map((e) => ws.find((w) => w.event === e)).filter((w): w is NonNullable<typeof w> => !!w);
  });
  // an event called off in the last year, not yet opened, and not warned again since
  const offs = createMemo(() => (game.forecast()?.calledOff ?? []).filter((c) => !seenOff().has(offKey(c)) && !game.forecast()?.warnings.some((w) => w.event === c.event)));
  // one pinned column at the head of the lane: called off first, then warnings to read
  const group = { display: "grid", gap: "4px", "justify-items": "start" } as const;
  return (
    <Show when={offs().length || items().length}>
    <div class="bw-unread bw-lane-head">
    <Show when={offs().length}>
      <nav style={group} aria-label={t("boardclock.protect.off.aria")} data-testid="bw-called-off-tabs">
        <p class="label bw-unread-title">{t("boardclock.protect.off.head")}</p>
        <ul class="bw-unread-list">
          <For each={offs()}>
            {(c) => (
              <li>
                <button type="button" class="bw-unread-slip on-slate" onClick={() => { game.setSelected(c.stopped[0]?.council ?? null); game.setWarning(c.event); }} data-testid="bw-called-off-tab">
                  <span class="bw-slip-pin" aria-hidden="true" />
                  {t("boardclock.protect.off.tab", { name: tx(c.name), place: councilName(model, c.stopped[0]?.council) })}
                </button>
              </li>
            )}
          </For>
        </ul>
      </nav>
    </Show>
    <Show when={items().length}>
      <nav style={group} aria-label={t("boardclock.unread.aria")} data-testid="bw-unread">
        <p class="label bw-unread-title">{t("boardclock.unread.title")}</p>
        <ul class="bw-unread-list">
          <For each={items()}>
            {(w) => (
              <li>
                <button type="button" class="bw-unread-slip on-slate" onClick={() => { game.setSelected(w.councils[0] ?? null); game.setWarning(w.event); }} data-testid="bw-unread-slip">
                  <span class="bw-slip-pin" aria-hidden="true" />
                  {t("boardclock.unread.item", { name: tx(w.name), place: councilName(model, w.councils[0]), when: whenWords(model, w.fromStep) })}
                </button>
              </li>
            )}
          </For>
        </ul>
      </nav>
    </Show>
    </div>
    </Show>
  );
}
