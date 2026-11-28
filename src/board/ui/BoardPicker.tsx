/**
 * The board picker on the start (v3-wales.md section 1): the boards on offer as paper tabs beside
 * the map of Wales, All Wales first and chosen. Picking one loads that board, lights its councils on
 * the map and says what it is about. A board holding a saved game says so on its tab. Shown only
 * when more than one board is offered; the list is data (./boards.ts).
 */
import { For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "./lang";
import { useBoards } from "./boards";
import { num, tx } from "./words";

export function BoardPicker(): JSX.Element {
  const boards = useBoards();
  const list = () => boards?.offered() ?? [];
  return (
    <Show when={boards && list().length > 1}>
      <nav class="bw-picker" aria-labelledby="bw-picker-title" data-testid="bw-picker">
        <p class="label bw-picker-title" id="bw-picker-title">{t("boardui.picker.title")}</p>
        <div class="bw-picker-tabs" role="radiogroup" aria-labelledby="bw-picker-title">
          <For each={list()}>
            {(b) => (
              <button
                type="button"
                role="radio"
                aria-checked={boards!.chosen() === b.id}
                class="bw-picker-tab"
                classList={{ chosen: boards!.chosen() === b.id }}
                onClick={() => boards!.choose(b.id)}
                data-testid={`bw-board-${b.id}`}
              >
                <Pair single={lang() === "cy"} text={b.name} class="bw-picker-name" />
                <span class="small bw-picker-count">{t("boardui.picker.councils", { n: num(b.councils.length) })}</span>
                <Show when={boards!.saved().has(b.id)}>
                  <span class="small bw-picker-saved" data-testid={`bw-board-saved-${b.id}`}>{t("boardui.picker.saved")}</span>
                </Show>
              </button>
            )}
          </For>
        </div>
        <Show when={list().find((b) => b.id === boards!.chosen())?.about}>
          {(about) => <p class="small bw-picker-about">{tx(about())}</p>}
        </Show>
      </nav>
    </Show>
  );
}
