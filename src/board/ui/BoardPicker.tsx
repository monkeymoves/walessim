/**
 * The board picker, the first question on the start sheet (v3-wales.md section 1): "Where do you
 * play?", the boards on offer as a row of paper tabs, regions first and All Wales last, with one
 * line saying a new player starts with a region (Luke's note 18: tabs out on the map went unseen).
 * Picking one loads that board and lights its councils on the map; the sheet's title and its two
 * lines about the board follow. A board holding a saved game says so on its tab. Shown only when
 * more than one board is offered; the list and its order are data (game.yaml, ./boards.ts).
 */
import { For, Show, type JSX } from "solid-js";
import { t } from "./lang";
import { useBoards } from "./boards";
import { tx } from "./words";

export function BoardPicker(): JSX.Element {
  const boards = useBoards();
  const list = () => boards?.offered() ?? [];
  return (
    <Show when={boards && list().length > 1}>
      <nav class="bw-picker" aria-labelledby="bw-picker-title" data-testid="bw-picker">
        <h2 class="t-3 bw-picker-title" id="bw-picker-title">{t("boardui.picker.title")}</h2>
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
                <span class="bw-picker-name">{tx(b.name)}</span>
                <Show when={boards!.saved().some((g) => g.board.id === b.id)}>
                  <span class="small bw-picker-saved" data-testid={`bw-board-saved-${b.id}`}>{t("boardui.picker.saved")}</span>
                </Show>
              </button>
            )}
          </For>
        </div>
        <p class="small bw-picker-hint">{t("boardui.picker.hint")}</p>
      </nav>
    </Show>
  );
}
