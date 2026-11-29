/**
 * Go again, right under the result (hour round: "make them want to play again"): one line on what
 * to try next time, read from this game's record (./nextTry.ts), a pick of start (this game's start
 * first chosen), and Play again, which starts the new game straight away with a fresh game number.
 */
import { createSignal, For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "../lang";
import { StampButton } from "../../../ui/parts";
import type { BoardModel, BoardState, Ending } from "../../engine/api";
import { useGame } from "../game";
import { branchName, tx } from "../words";
import { nextTry } from "./nextTry";
import { freshNumber } from "../startOffer";

/** A fresh game number: chance belongs to the UI, the engine only ever sees the number. */
/** The line on what to try next time, or "" when the game's record gives none. */
export function nextTryLine(model: BoardModel, state: BoardState, ending: Ending): string {
  let n: ReturnType<typeof nextTry> = null;
  try { n = nextTry(model, state); } catch { /* the line falls back to the route not taken */ }
  if (n?.kind === "group") return t("boardend.again.group", { group: tx(n.name), n: n.of });
  if (n?.kind === "branch") return t("boardend.again.branch", { branch: branchName(model, n.branch) });
  const route = tx(model.endings.find((e) => e.id === ending.notBuilt.id)?.route);
  return route ? t("boardend.again.prompt", { route }) : "";
}

export function Again(props: { model: BoardModel; base: BoardModel; state: BoardState; ending: Ending }): JSX.Element {
  const game = useGame();
  const [pick, setPick] = createSignal(props.state.start);
  const line = nextTryLine(props.model, props.state, props.ending);
  return (
    <section class="be-again" aria-labelledby="be-again-title" data-testid="be-again">
      <h2 class="t-3" id="be-again-title">{t("boardend.again.title")}</h2>
      <Show when={line}><p class="story" data-testid="be-next-try">{line}</p></Show>
      <div class="be-again-starts" role="radiogroup" aria-label={t("boardend.again.pick")}>
        <span class="small">{t("boardend.again.pick")}</span>
        <For each={props.base.starts}>
          {(s) => (
            <button type="button" role="radio" aria-checked={pick() === s.id} class="be-again-start" classList={{ chosen: pick() === s.id }} onClick={() => setPick(s.id)} data-testid={`be-again-${s.id}`}>
              <Pair single={lang() === "cy"} text={s.name} />
              <Show when={s.id === props.state.start}> <span class="small">{t("boardend.again.same")}</span></Show>
            </button>
          )}
        </For>
      </div>
      <StampButton onClick={() => game.start(freshNumber(), pick())} data-testid="bw-again">{t("boardend.again.go")}</StampButton>
      <p class="small">{t("boardend.again.note")}</p>
    </section>
  );
}
