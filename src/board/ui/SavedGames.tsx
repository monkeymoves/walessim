/**
 * The games saved in this browser (Luke's note 19), folded under the board picker on the start: one
 * row a board with a save, saying which game it is and how far it got, with Open (choose that board)
 * and Delete. Delete asks once more before it removes the save, since it cannot be undone. The
 * route deletes it (./boards.ts forgetGame), and the board on screen also drops it from its own
 * game (./game.ts newGame), so the start stops offering Carry on. Only a board's run and ended
 * mark go: its settings and tips stay, and nothing else in storage is touched.
 */
import { createSignal, For, Show, type JSX } from "solid-js";
import { t } from "./lang";
import { useBoards, type SavedGame } from "./boards";
import { useGame } from "./game";
import { TabButton } from "../../ui/parts";
import { tx, whenWords } from "./words";

export function SavedGames(): JSX.Element {
  const boards = useBoards();
  const game = useGame();
  const model = game.baseModel;
  const [asking, setAsking] = createSignal<string | null>(null);
  const list = () => boards?.saved() ?? [];

  const status = (g: SavedGame): string => {
    if (g.gameNumber === null || g.step === null) return t("boardui.saves.unreadable");
    if (g.ended) return t("boardui.saves.ended", { n: g.gameNumber, year: model.game.end_year });
    // every board keeps the one calendar (game.yaml), so this board's model names any board's step
    return t("boardui.saves.inPlay", { n: g.gameNumber, when: whenWords(model, Math.min(g.step, model.game.steps)) });
  };

  const remove = (id: string) => {
    setAsking(null);
    boards!.forget(id);
    if (id === model.game.board) game.newGame();
  };

  return (
    <Show when={boards && list().length}>
      <details class="bw-saves" data-testid="bw-saves">
        <summary class="small bw-saves-summary">{t("boardui.saves.title", { n: list().length })}</summary>
        <p class="small bw-saves-note">{t("boardui.saves.note")}</p>
        <ul class="bw-saves-list">
          <For each={list()}>
            {(g) => (
              <li class="bw-saves-row" data-testid={`bw-save-${g.board.id}`}>
                <span class="bw-saves-what">
                  <span class="strong">{tx(g.board.name)}</span>
                  <span class="small">{status(g)}</span>
                </span>
                <Show
                  when={asking() === g.board.id}
                  fallback={
                    <span class="bw-saves-acts">
                      <Show when={boards!.chosen() !== g.board.id}>
                        <TabButton onClick={() => boards!.choose(g.board.id)} data-testid={`bw-save-open-${g.board.id}`}>{t("boardui.saves.open")}</TabButton>
                      </Show>
                      <TabButton onClick={() => setAsking(g.board.id)} data-testid={`bw-save-delete-${g.board.id}`}>{t("boardui.saves.delete")}</TabButton>
                    </span>
                  }
                >
                  <span class="bw-saves-acts" role="group" aria-label={t("boardui.saves.confirm")}>
                    <span class="small strong">{t("boardui.saves.confirm")}</span>
                    <TabButton onClick={() => remove(g.board.id)} data-testid={`bw-save-yes-${g.board.id}`}>{t("boardui.saves.yes")}</TabButton>
                    <TabButton onClick={() => setAsking(null)} data-testid={`bw-save-keep-${g.board.id}`}>{t("boardui.saves.keep")}</TabButton>
                  </span>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </details>
    </Show>
  );
}
