/**
 * The end of a game of the board (docs/design/v2-board.md 16.5.3), in order: the result (the
 * verdict, both scores, what you did best, your record, and in a hard game the turns you could have taken),
 * what to try next time with Play again (./Again.tsx), the
 * time-lapse with its turning points, the name of the Wales you built, your Wales in six chapters,
 * then and now, the letter, the Wales you did not build, the count (folded), and the run code.
 * The screen carries the result band (`data-band`), so the rare extremes, The lost years and The
 * bright years (Luke's note 5), are set on their own stock (end.css).
 *
 * Loaded lazily by the board route as a default export with no props. It reads the game with
 * `useGame()`. A run opened from a code is shown in place of the player's own until they go back.
 * A game played on changed rules (the rule book's dials) says so under the result, reads every
 * screen on its own rules, and counts its endings apart from games on the normal rules.
 */
import { createEffect, createMemo, createSignal, ErrorBoundary, For, Show, type JSX } from "solid-js";
import { lang, Pair, t } from "../lang";
import { LangToggle, PaperSheet, ThreadButton } from "../../../ui/parts";
import * as api from "../../engine/api";
import type { BoardModel, BoardState, CouncilCode, Ending, EvidenceLine } from "../../engine/api";
import { useGame } from "../game";
import { say, tx } from "../words";
import { gameOverrides, ruleChanges, rulesModel } from "../ruleChanges";
import { Again } from "./Again";
import { ChangedRules } from "./ChangedRules";
import { Chapters, chapterName } from "./Chapters";
import { Count } from "./Count";
import { foundEndings, noteEnding } from "./found";
import { Letter } from "./Letter";
import { NotBuilt } from "./NotBuilt";
import { RunCode } from "./RunCode";
import { ThenNow } from "./ThenNow";
import { TimeLapse } from "./TimeLapse";
import { Verdict } from "./Verdict";
import { nameLabelKey, termsOf, turningFrames } from "./view";
import "./end.css";

/** A game at its end: its state, its ending, and the model with the rules it was played on. */
interface View { state: BoardState; ending: Ending; model: BoardModel; changed: boolean }

export default function EndScreen(): JSX.Element {
  const game = useGame();
  const base = game.baseModel;
  const [opened, setOpened] = createSignal<BoardState | null>(null);
  const [found, setFound] = createSignal<string[]>([]);

  const view = createMemo<View | null>(() => {
    const s = opened() ?? game.state();
    if (!s || s.phase !== "ended") return null;
    const own = gameOverrides(s);
    const model = rulesModel(base, own);
    try {
      return { state: s, ending: api.ending(model, s), model, changed: ruleChanges(base, own).length > 0 };
    } catch (e) {
      console.warn("board: the ending could not be judged", e);
      return null;
    }
  });

  // the player's own ending counts as found, in the tally of its rules; a run opened from a code
  // does not count, and shows the tally of the player's own rules
  createEffect(() => {
    const v = view();
    if (!v) return;
    setFound(opened() ? foundEndings(base, v.changed) : noteEnding(base, v.ending.id, v.changed));
  });

  const open = (s: BoardState) => { setOpened(s); window.scrollTo?.({ top: 0 }); };

  return (
    <div class="be" data-testid="bw-end">
      <header class="be-head">
        <a class="inklink small" href="#/">{t("boardend.home")}</a>
        <span class="t-year be-head-year">{base.game.end_year}</span>
        <LangToggle />
      </header>
      <Show when={view()} keyed fallback={<NotEnded />}>
        {(v) => <Body view={v} base={base} opened={!!opened()} found={found()} onOpen={open} onBack={() => setOpened(null)} />}
      </Show>
    </div>
  );
}

function NotEnded(): JSX.Element {
  const game = useGame();
  return (
    <PaperSheet class="be-notice" role="alert">
      <p class="t-3">{t("boardend.notEnded")}</p>
      <button type="button" class="btn btn-tab" onClick={() => game.newGame()}>{t("boardend.again.go")}</button>
    </PaperSheet>
  );
}

function Body(props: { view: View; base: BoardModel; opened: boolean; found: string[]; onOpen: (s: BoardState) => void; onBack: () => void }): JSX.Element {
  const { state, ending, model } = props.view;
  const frames = api.frames(model, state);
  const story = ending.story ?? api.story(model, state);
  const points = turningFrames(frames, story.turningPoints);
  const terms = termsOf(model, story.chapters).map((x) => ({ ...x, name: chapterName(model, x.rec, x.fromYear, x.toYear) }));
  const [focus, setFocus] = createSignal<CouncilCode | null>(null);
  const showCouncil = (c: CouncilCode) => { setFocus(c); document.querySelector("[data-testid=be-thennow]")?.scrollIntoView?.({ behavior: "smooth", block: "start" }); };
  return (
    <main class="be-main" aria-labelledby="be-name" data-band={ending.scores.band}>
      <Show when={props.opened}>
        <p class="be-opened small" role="status">{t("boardend.code.viewing", { n: String(state.gameNumber) })}</p>
      </Show>
      <Verdict model={model} state={state} ending={ending} frames={frames} onCouncil={showCouncil} />
      <ChangedRules base={props.base} state={state} />
      <Again model={model} base={props.base} state={state} ending={ending} />
      <ErrorBoundary fallback={<p class="small">{t("boardend.lapse.failed")}</p>}>
        <TimeLapse model={model} state={state} frames={frames} points={points} terms={terms} />
      </ErrorBoundary>
      <section class="be-name" data-testid="be-name">
        <p class="label be-name-label">{t(nameLabelKey(ending.scores.band))}</p>
        <h1 class="t-1" id="be-name"><Pair single={lang() === "cy"} text={ending.name} /></h1>
        <p class="story">{tx(ending.summary)}</p>
        <ul class="be-evidence">
          <For each={ending.evidence.filter((e) => say(e.say))}>{(e) => <Evidence line={e} />}</For>
        </ul>
      </section>
      <Chapters model={model} chapters={story.chapters} />
      <ThenNow model={model} frames={frames} mostChanged={ending.mostChanged} focus={focus()} />
      <Letter model={model} ending={ending} state={state} opened={props.opened} />
      <NotBuilt model={model} ending={ending} last={frames[frames.length - 1]!} />
      <Count model={model} ending={ending} found={props.found} changed={props.view.changed} />
      <RunCode model={props.base} state={state} ending={ending} opened={props.opened} onOpen={props.onOpen} onBack={props.onBack} />
    </main>
  );
}

function Evidence(props: { line: EvidenceLine }): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const why = () => (props.line.why ? say(props.line.why.say) : "");
  return (
    <li class="story-small">
      {say(props.line.say)}{" "}
      <Show when={why()}>
        <ThreadButton onClick={() => setOpen(!open())} aria-expanded={open()}>{t("boardend.name.why")}</ThreadButton>
        <Show when={open()}><span class="small be-why-line"> {why()}</span></Show>
      </Show>
    </li>
  );
}
