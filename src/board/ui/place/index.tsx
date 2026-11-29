/**
 * A place visit on the board (docs/design/v2-board.md section 9): the Rhondda's tips (T1, v1's
 * board and grading reused through the engine), Bethesda's threads and tests (T2, the same way), or
 * a light place with one hard choice (T3: Ebbw Vale, Rhyl, Port Talbot, Machynlleth). A new place of
 * a known template is data only (model/board/places/). Loaded
 * lazily by the board screen as a default export with no props, while `game.visit()` holds a place
 * id. The choice goes to the engine as `{ kind: "visit", place, picks }`; the engine grades it.
 * The clock is held while a place is open (16.2.3).
 */
import { createSignal, Match, onCleanup, onMount, Show, Switch, type JSX } from "solid-js";
import { lang, Pair, t } from "../lang";
import { TabButton } from "../../../ui/parts";
import { eventNoun, placesVisited, ruledModel, visitResult, type Action, type BoardModel, type BoardState, type PlaceDef, type VisitResult } from "../../engine/api";
import { visitBlockWords } from "../blockers";
import { useGame } from "../game";
import { councilName, projectName, tx } from "../words";
import { LightPlace } from "./LightPlace";
import { RhonddaPlace } from "./Rhondda";
import { ThreadsPlace } from "./Threads";
import { VisitResultCard } from "./VisitResult";
import "./place.css";

/** "Visit 2 of 4 this game": this visit's place among the game's visits (game.yaml `visits_max`). */
export function visitCount(model: BoardModel, state: BoardState): string {
  return t("boardend.visit.count", { n: placesVisited(state).length + 1, max: model.game.visits_max });
}

/** Why this place is asking now, from the pending visit: the project or event that offered it. */
export function offeredBy(model: BoardModel, state: BoardState, place: PlaceDef): string {
  const p = state.pending.find((x) => x.kind === "visit" && x.place === place.id);
  if (!p || p.kind !== "visit") return "";
  if ("project" in p.offeredBy) return t("boardend.place.offeredBuild", { project: projectName(model, p.offeredBy.project), council: councilName(model, place.council) });
  const ev = model.events.find((e) => e.id === (p.offeredBy as { event: string }).event);
  return ev ? t("boardend.place.offeredEvent", { event: t(eventNoun(ev.id)), council: councilName(model, place.council) }) : "";
}

export default function PlaceVisit(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const place = () => model.places.find((p) => p.id === game.visit());
  const [result, setResult] = createSignal<VisitResult | null>(null);
  const grade = () => result()?.grade ?? null;
  const [error, setError] = createSignal("");
  let sheet!: HTMLDivElement;

  const leave = () => game.setVisit(null);
  /** Why this visit cannot be made now (an offer that lapsed while the sheet was open), or null. */
  const blocked = () => {
    const p = place(), s = game.state();
    return p && s && !grade() ? visitBlockWords(model, s, p.id) : null;
  };
  const choose = (picks: string[]) => {
    const p = place(), s = game.state();
    if (!p || !s) return;
    const action: Extract<Action, { kind: "visit" }> = { kind: "visit", place: p.id, picks };
    if (!game.act(action)) { setError(visitBlockWords(model, s, p.id) ?? t("boardend.place.notNow")); return; }
    // the numbers the engine used, on the rules this game plays (the dials)
    setResult(visitResult(ruledModel(model, s), s, game.state()!, action));
  };

  onMount(() => {
    sheet.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !grade()) leave(); };
    window.addEventListener("keydown", esc);
    onCleanup(() => window.removeEventListener("keydown", esc));
  });

  return (
    <div class="bp-visit" role="dialog" aria-modal="true" aria-labelledby="bp-title" data-testid="bp-visit" data-needs-card ref={sheet} tabindex="-1">
      <Show when={place()} fallback={<Missing onLeave={leave} />}>
        {(p) => (
          <div class="bp-sheet sheet">
            <header class="bp-head">
              <Pair single={lang() === "cy"} text={p().name} as="h2" class="t-1" id="bp-title" />
              <p class="small">{councilName(model, p().council)}</p>
              <Show when={game.state() && !grade()}><p class="small" data-testid="bp-count">{visitCount(model, game.state()!)}</p></Show>
              <Show when={game.state() && offeredBy(model, game.state()!, p())}><p class="small">{offeredBy(model, game.state()!, p())}</p></Show>
              <p class="story">{tx(p().prompt)}</p>
              <p class="story-small bp-hard">{tx(p().why_hard)}</p>
            </header>
            <Show when={!result()} fallback={<VisitResultCard model={model} place={p()} result={result()!} onDone={leave} />}>
              <Show when={!blocked()} fallback={<Blocked reason={blocked()!} onLeave={leave} />}>
              <Switch fallback={<Missing onLeave={leave} />}>
                <Match when={p().template === "T3" && p().options?.length}>
                  <LightPlace model={model} place={p()} onChoose={(id) => choose([id])} onLeave={leave} />
                </Match>
                <Match when={p().template === "T1"}>
                  <RhonddaPlace model={model} place={p()} onChoose={choose} onLeave={leave} />
                </Match>
                <Match when={p().template === "T2"}>
                  <ThreadsPlace model={model} place={p()} onChoose={choose} onLeave={leave} />
                </Match>
              </Switch>
              </Show>
              <Show when={error()}><p class="small bp-error" role="alert">{error()}</p></Show>
            </Show>
          </div>
        )}
      </Show>
    </div>
  );
}

function Blocked(props: { reason: string; onLeave: () => void }): JSX.Element {
  return (
    <div class="bp-graded" data-testid="bp-blocked">
      <p class="story" role="status">{props.reason}</p>
      <TabButton onClick={() => props.onLeave()} data-testid="bp-leave" data-needs="visit">{t("boardend.place.close")}</TabButton>
    </div>
  );
}

function Missing(props: { onLeave: () => void }): JSX.Element {
  return (
    <div class="bp-sheet sheet">
      <p class="t-3" id="bp-title">{t("boardend.place.missing")}</p>
      <TabButton onClick={() => props.onLeave()} data-needs="visit">{t("boardend.place.leave")}</TabButton>
    </div>
  );
}
