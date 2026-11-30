/**
 * The route #/bwrdd: the board (docs/design/v2-board.md, v3-wales.md section 1). Loads the list of
 * boards (public/boards.json) and the chosen board's model (public/board-model.<id>.json), or the
 * three council fixture while no real model is built (said on screen), then shows the start with
 * its board picker, the board, or the end. Choosing another board on the start loads that board's
 * model and gives it its own game. The paper map's geography comes from the shell, loaded once for v1.
 */
import { createEffect, createMemo, createResource, createSignal, ErrorBoundary, lazy, Match, Show, Switch, type JSX } from "solid-js";
import { t } from "./lang";
import { PaperSheet, StampButton, TabButton } from "../../ui/parts";
import { geo } from "../../ui/shell/model";
import { navigate } from "../../ui/shell/router";
import { useNarrow } from "../../ui/shell/viewport";
import { isStaleBuild } from "../../ui/shell/staleBuild";
import { boardFixture, type BoardModel } from "../engine/api";
import { loadBoardIndex, loadBoardModel, type BoardIndex } from "../model";
import { BoardScreen } from "./BoardScreen";
import { BoardsContext, forgetGame, offeredBoards, savedGames, openingBoard, sharedPrefix, type Boards } from "./boards";
import { createGame, GameContext, store } from "./game";
import { PICKED_KEY } from "./saveKeys";
import { StartScreen } from "./StartScreen";
import { nameIdsFrom, tx } from "./words";
import "./styles/index.css";
import "./wales.css";

/** The end screen (time-lapse, chapters, then and now, the letter), loaded when a game ends. */
const EndScreen = lazy(() => import("./end/index"));

type Loaded = { model: BoardModel; fixture: boolean };

/** The list of boards, or null where it is not built (the default model alone is then played). */
async function loadIndex(): Promise<BoardIndex | null> {
  try { return await loadBoardIndex(); } catch (e) { console.info("board: no list of boards, playing the default board", e); return null; }
}

/** Each board's model is fetched once a visit. */
const models = new Map<string, Promise<Loaded>>();

function loadModel(board: string): Promise<Loaded> {
  const known = models.get(board);
  if (known) return known;
  const p = (board === "" ? loadBoardModel() : loadBoardModel(board))
    .then((model) => ({ model, fixture: !!model.meta.fixture }))
    .catch((e) => {
      console.info("board: using the three council fixture until the board model is built", e);
      models.delete(board);
      return { model: boardFixture(), fixture: true };
    });
  models.set(board, p);
  return p;
}

export default function BoardRoute(): JSX.Element {
  const narrow = useNarrow();
  const [index] = createResource(loadIndex);
  const offered = createMemo(() => offeredBoards(index() ?? null));
  const [picked, setPicked] = createSignal<string | null>(null);
  /** The board on screen: the one picked, else the last played, else the first offered ("" for the default model alone). */
  const chosen = createMemo(() => (index.loading ? null : picked() ?? openingBoard(offered(), store.get(PICKED_KEY)) ?? ""));
  const [loaded] = createResource(chosen, loadModel);
  /** Bumped when the start screen shows, so the saved marks are read again after a game. */
  const [savesSeen, setSavesSeen] = createSignal(0);
  const boards: Boards = {
    offered,
    chosen: () => chosen() || null,
    choose: (id) => setPicked(id),
    saved: () => {
      savesSeen();
      const m = loaded.latest?.model;
      return m && !loaded.latest?.fixture ? savedGames(offered(), sharedPrefix(m.game.save_key, m.game.board), store.get) : [];
    },
    forget: (id) => {
      const m = loaded.latest?.model;
      if (!m || loaded.latest?.fixture) return;
      forgetGame(sharedPrefix(m.game.save_key, m.game.board), id, store.remove);
      setSavesSeen((n) => n + 1);
    },
  };
  createEffect(() => { const l = loaded.latest; if (l) document.title = t("boardui.doc.title", { region: tx(l.model.game.region) }); });
  return (
    <div class="bw" data-testid="board">
      <Show when={narrow()}>
        <PaperSheet class="bw-notice" role="note">
          <p class="t-3">{t("boardui.narrow.title")}</p>
          <p class="story-small">{t("boardui.narrow.body")}</p>
          <TabButton onClick={() => navigate("#/")}>{t("boardui.narrow.back")}</TabButton>
        </PaperSheet>
      </Show>
      {/* a game under the narrow notice stays mounted, paused, so widening the window brings it back */}
      <Switch fallback={<Show when={!narrow()}><p class="loading small" role="status">{t("boardui.loading")}</p></Show>}>
        <Match when={loaded.error && !narrow()}>
          <PaperSheet class="bw-notice" role="alert">
            <p class="t-3">{t("boardui.error.title")}</p>
            <StampButton onClick={() => location.reload()}>{t("boardui.error.retry")}</StampButton>
          </PaperSheet>
        </Match>
        <Match when={loaded.latest && geo()}>
          <BoardsContext.Provider value={boards}>
            <Show when={loaded.latest} keyed>
              {(l) => <Game model={l.model} fixture={l.fixture} narrow={narrow()} onStart={() => setSavesSeen((n) => n + 1)} />}
            </Show>
          </BoardsContext.Provider>
        </Match>
      </Switch>
    </div>
  );
}

function Game(props: { model: BoardModel; fixture: boolean; narrow: boolean; onStart: () => void }): JSX.Element {
  const game = createGame(props.model);
  nameIdsFrom(props.model);
  createEffect(() => { if (game.screen() === "start") props.onStart(); });
  // time never runs under the narrow notice
  createEffect(() => { if (props.narrow) game.clock.pause(); });
  return (
    <div class="bw-game" style={{ display: props.narrow ? "none" : "contents" }}>
    <GameContext.Provider value={game}>
      <ErrorBoundary fallback={(e, reset) => <Broken message={String(e?.message ?? e)} reset={() => { game.newGame(); reset(); }} />}>
        <Switch>
          <Match when={game.screen() === "start"}>
            <StartScreen fixture={props.fixture} />
          </Match>
          <Match when={game.screen() === "end"}>
            <EndScreen />
          </Match>
          <Match when={game.state()}>
            <BoardScreen fixture={props.fixture} />
          </Match>
        </Switch>
      </ErrorBoundary>
    </GameContext.Provider>
    </div>
  );
}

/** Something broke. A file from an older build (staleBuild.ts) only needs a reload, and the saved game carries on. */
function Broken(props: { message: string; reset: () => void }): JSX.Element {
  const stale = isStaleBuild(props.message);
  return (
    <PaperSheet class="bw-notice" role="alert">
      <p class="t-3">{t(stale ? "boardui.error.newBuild" : "boardui.error.broken")}</p>
      <p class="small">{stale ? t("boardui.error.newBuildNote") : props.message}</p>
      <Show when={stale} fallback={<StampButton onClick={props.reset}>{t("boardui.error.newGame")}</StampButton>}>
        <StampButton onClick={() => location.reload()} data-testid="bw-reload">{t("boardui.error.reload")}</StampButton>
      </Show>
    </PaperSheet>
  );
}

export { useGame } from "./game";
