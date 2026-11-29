/**
 * The Next line: one standing line under the top strip that names the move that pays (playtest 11:
 * 8 of 8 cold players felt doomed, and the winning play, concentrate on one branch and spend the
 * coins, was never said). It reads the road to each branch's keystone (./branchPath.ts
 * `strongestRoad`): the nearest gate on the strongest branch, or an open keystone to start, and the
 * idle coins. With no branch started it names the council furthest behind. Clicking it opens the
 * build menu in the council picked, or else in that council. It replaces the run-up card and the
 * full purse stop (v3-wales.md section 2). The words are in ./nextWords.ts.
 */
import { Show, type JSX } from "solid-js";
import { t } from "./lang";
import { useGame } from "./game";
import { behindCouncil, nextWords } from "./nextWords";
import { councilName } from "./words";
import "./styles/next.css";

export function NextLine(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const live = () => {
    const s = game.state();
    return game.screen() === "board" && s && s.phase !== "ended" ? s : null;
  };
  const target = () => { const s = live(); return game.selected() ?? (s ? behindCouncil(model, s) : null); };
  const open = () => {
    const code = target();
    if (!code) return;
    game.setSelected(code);
    game.setSheet("build");
  };
  return (
    <Show when={live()}>
      {(s) => (
        <button type="button" class="bw-next small" onClick={open} title={t("boardui.next.open", { council: councilName(model, target()) })} data-testid="bw-next-line">
          <b class="bw-next-label">{t("boardui.next.label")}</b> <span>{nextWords(model, s())}</span>
        </button>
      )}
    </Show>
  );
}
