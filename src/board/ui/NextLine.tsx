/**
 * The Next line: one standing line under the top strip that names the move that pays (playtest 11:
 * 8 of 8 cold players felt doomed, and the winning play, concentrate on one branch and spend the
 * coins, was never said). It reads the road to each branch's keystone (./branchPath.ts
 * `strongestRoad`): the nearest gate on the strongest branch, or an open keystone to start, and the
 * idle coins. With no branch started it names the council furthest behind. Clicking it opens the
 * build menu in the council picked, or else in that council. It replaces the run-up card and the
 * full purse stop (v3-wales.md section 2). The words are in ./nextWords.ts.
 * The hour round: it is the one place for advice, so the election move (what wins the next count)
 * moved here from the backers chip, and a line naming a council opens the build menu there.
 * The hour recheck: idle coins give the line a red edge so a full purse is hard to miss (blocker 3).
 * Luke's note 15 ("the build menu, or take action, should be prominent"): the line now sits in an
 * action bar that leads with a Build stamp, with the coins to spend, and a Laws tab, with the
 * changes left, so what can be done is never only inside a council panel.
 */
import { createMemo, Show, type JSX } from "solid-js";
import { t } from "./lang";
import { StampButton, TabButton } from "../../ui/parts";
import { useGame } from "./game";
import { behindCouncil, coinsIdle, nextMove } from "./nextWords";
import { councilName, wholeCoins } from "./words";
import "./styles/next.css";

export function NextLine(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const live = () => {
    const s = game.state();
    return game.screen() === "board" && s && s.phase !== "ended" ? s : null;
  };
  // the election move reads every council's lever, so once a state
  const move = createMemo(() => { const s = live(); return s ? nextMove(model, s) : null; });
  const target = () => { const s = live(); return move()?.council ?? game.selected() ?? (s ? behindCouncil(model, s) : null); };
  const open = () => {
    const code = target();
    if (!code) return;
    game.setSelected(code);
    game.setSheet("build");
  };
  const building = () => game.sheet() === "build";
  /** Laws are closed until the first election when the first term has no law change (game.yaml `law_changes_first_term`). */
  const lawsClosed = () => model.game.law_changes_first_term === 0 && (live()?.election.records.length ?? 0) === 0;
  return (
    <Show when={live()}>
      <div class="bw-actions" data-testid="bw-actions">
        <StampButton class="bw-act-build" onClick={() => (building() ? game.setSheet(null) : open())} aria-expanded={building()} data-testid="bw-act-build">
          <span>{building() ? t("boardui.actions.closeBuild") : t("boardui.actions.build")}</span>
          <Show when={!building()}><span class="bw-act-sub">{t("boardui.actions.coins", { n: wholeCoins(live()!.coins) })}</span></Show>
        </StampButton>
        <TabButton class="bw-act-laws" onClick={() => game.setSheet(game.sheet() === "laws" ? null : "laws")} aria-expanded={game.sheet() === "laws"} data-testid="bw-act-laws">
          <span>{t("boardui.actions.laws")}</span>
          <span class="bw-act-sub">{lawsClosed() ? t("boardui.actions.lawsFrom", { year: model.game.election_years[0] ?? "" }) : t("boardui.actions.lawsLeft", { n: live()!.lawChangesLeft })}</span>
        </TabButton>
        <button type="button" class="bw-next small" classList={{ "bw-next-idle": coinsIdle(model, live()!.coins) }} onClick={open} title={t("boardui.next.open", { council: councilName(model, target()) })} data-testid="bw-next-line">
          <b class="bw-next-label">{t("boardui.next.label")}</b> <span>{move()?.words}</span>
        </button>
      </div>
    </Show>
  );
}
