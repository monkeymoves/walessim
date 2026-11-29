/**
 * A place with threads and tests on the board (template T2): v1's Bethesda board reused through the
 * engine, as the Rhondda reuses T1. Its options, tests and catches come whole from v1's place board,
 * which the build copies into the board model; the engine grades the picks. This screen lets the
 * player pick up to the board's number of threads, on the council drawn close, in a list that works
 * by keyboard, with what each choice helps and its catch. The place's sourced lines (PlaceFacts)
 * sit under the tests.
 */
import { createSignal, For, Show, type JSX } from "solid-js";
import { hasKey, t, tn } from "../lang";
import { StampButton, TabButton } from "../../../ui/parts";
import type { BoardModel, PlaceDef } from "../../engine/api";
import { councilName, tx } from "../words";
import { CouncilClose } from "./CouncilClose";
import { PlaceFacts } from "./PlaceFacts";
import { threadNotes } from "./placeWords";

/** What a choice helps, in v1's own words for the place (place.json `bethesda.flags.*`). */
const FLAG_KEY = (place: string, flag: string) => `place.${place}.flags.${flag}`;

export function ThreadsPlace(props: { model: BoardModel; place: PlaceDef; onChoose: (picks: string[]) => void; onLeave: () => void }): JSX.Element {
  const board = () => props.place.board;
  const options = () => board()?.options ?? [];
  const max = () => Math.max(1, board()?.threads ?? 3);
  const [picks, setPicks] = createSignal<string[]>([]);
  const toggle = (id: string) => {
    const cur = picks();
    setPicks(cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < max() ? [...cur, id] : cur);
  };
  const flag = (f: string) => (hasKey(FLAG_KEY(board()!.id, f)) ? t(FLAG_KEY(board()!.id, f)) : f);
  return (
    <div class="bp-rhondda bp-threads" data-testid="bp-threads">
      <Show when={options().length} fallback={<NoBoard onChoose={() => props.onChoose([])} onLeave={props.onLeave} />}>
        {/* the council, the tests and the facts on the left, so the choices and Go sit in view at 1280 by 800 */}
        <div class="bp-light-side bp-threads-about">
          <CouncilClose code={props.place.council} focus={props.place.name.en} label={t("boardend.place.mapAria", { council: councilName(props.model, props.place.council) })} />
          <h3 class="t-3">{t("boardend.threads.tests")}</h3>
          <ul class="bp-tests">
            <For each={board()?.tests ?? []}>{(x) => <li><span class="strong">{tx(x.name)}</span> <span class="small">{tx(x.description)}</span></li>}</For>
          </ul>
          <PlaceFacts place={props.place.id} />
        </div>
        <div class="bp-light-side">
          <p class="small" role="status">{t("boardend.threads.picked", { n: picks().length, max: max() })}</p>
          <ol class="bp-tips" aria-label={t("boardend.threads.list")} data-needs="visit">
            <For each={options()}>
              {(o) => (
                <li>
                  <label class="bp-tiprow" classList={{ picked: picks().includes(o.id) }}>
                    <input
                      type="checkbox"
                      checked={picks().includes(o.id)}
                      disabled={!picks().includes(o.id) && picks().length >= max()}
                      onChange={() => toggle(o.id)}
                      data-testid="bp-thread"
                    />
                    <span class="data bp-tip-n">{o.n}</span>
                    <span class="bp-tip-text">
                      <span class="strong">{tx(o.name)}</span>
                      <span class="small bp-thread-flags">{t("boardend.threads.helps", { list: o.flags.map(flag).join(t("boardend.list.sep")) })}</span>
                      {/* v1's catch for a choice that needs a v1 card names that card: the board says it adds nothing instead */}
                      <Show when={!o.requires_card}><span class="small bp-tip-facts">{t("boardend.threads.catch", { text: tx(o.catch) })}</span></Show>
                      <For each={threadNotes(board()!, o)}>{(n) => <span class="small bp-tip-facts">{n}</span>}</For>
                    </span>
                  </label>
                </li>
              )}
            </For>
          </ol>
          <div class="bp-actions">
            <StampButton onClick={() => props.onChoose(picks())} why={picks().length ? null : t("boardend.threads.pickFirst")} data-testid="bp-choose">
              {picks().length ? tn("boardend.threads.make", picks().length) : t("boardend.threads.makeNone")}
            </StampButton>
            <TabButton onClick={() => props.onLeave()} data-testid="bp-leave">{t("boardend.place.leave")}</TabButton>
          </div>
          <p class="small">{t("boardend.visit.leaveNote")}</p>
        </div>
      </Show>
    </div>
  );
}

/** The model has no board copied in: the engine grades the visit "OK", and the screen says so. */
function NoBoard(props: { onChoose: () => void; onLeave: () => void }): JSX.Element {
  return (
    <div class="bp-light-side">
      <p class="story-small">{t("boardend.threads.noBoard")}</p>
      <div class="bp-actions" data-needs="visit">
        <StampButton onClick={() => props.onChoose()} data-testid="bp-choose">{t("boardend.rhondda.goAnyway")}</StampButton>
        <TabButton onClick={() => props.onLeave()} data-testid="bp-leave">{t("boardend.place.leave")}</TabButton>
      </div>
    </div>
  );
}
