// The app shell: loads the model and the map, routes by hash, shows the top bar, the phone
// notice and the modified rule set badge. Every screen but the title is loaded lazily, so the
// first paint carries only the title and its map. The title and the board need only the map's
// geography; the atlas, the rule book and the first game (Yfory) wait for the model too.
import { createEffect, ErrorBoundary, lazy, Match, Show, Suspense, Switch, type Component, type JSX } from "solid-js";
import { t } from "../../i18n";
import { pruneOverrides } from "../book/overrides";
import { PaperSheet, StampButton, TabButton } from "../parts";
import { geo, model, modelError, modelStatus, startGeo, startLoading } from "./model";
import { route, navigate, type RouteName } from "./router";
import { TitleScreen, type TitleBoard } from "./TitleScreen";
import { TopBar } from "./TopBar";
import { useNarrow } from "./viewport";
// the board's save keys import nothing, so reading them costs the title no board code
import { savedBoard } from "../../board/ui/saveKeys";
import "./shell.css";

/**
 * Every screen but the title brings its strings with it, fetched beside its code and in place
 * before it draws (src/i18n/strings.ts, ADR 0015). No module reads a string as it loads, so the
 * two can arrive in either order.
 */
function withStrings<T>(load: () => Promise<T>): () => Promise<T> {
  return () => Promise.all([load(), import("../../i18n/strings")]).then(([m]) => m);
}

const gameModules = import.meta.glob<{ default: Component }>("../game/index.tsx");
const gameLoader = gameModules["../game/index.tsx"];
const Game = gameLoader ? lazy(withStrings(gameLoader)) : null;
// the board (v2), beside v1, loaded only on its own route (docs/design/v2-board.md section 12)
const Board = lazy(withStrings(() => import("../../board/ui")));
const Atlas = lazy(withStrings(() => import("../atlas/Atlas").then((m) => ({ default: m.Atlas }))));
const Book = lazy(withStrings(() => import("../book/Book").then((m) => ({ default: m.Book }))));

/** The title's one way to the board (ADR 0015): which board holds a game, its name, and getting the board ready while the title is read. */
const titleBoard: TitleBoard = {
  name: (id) => import("../../board/ui/warm").then((m) => m.boardName(id)),
  warm: () => import("../../board/ui/warm").then((m) => m.warmBoard()),
  saved: () => savedBoard(),
};

/** Routes that draw only the map and need no model. */
const GEO_ONLY: ReadonlySet<RouteName> = new Set(["title", "bwrdd"]);

export function App(): JSX.Element {
  const narrow = useNarrow();
  createEffect(() => { if (GEO_ONLY.has(route().name)) void startGeo(); else void startLoading(); });
  createEffect(() => {
    const m = model();
    if (m) pruneOverrides(m);
  });
  createEffect(() => {
    const r = route();
    const key = r.name === "title" ? "shell.doc.title" : `shell.doc.${r.name}`;
    document.title = t(key);
  });
  return (
    <Switch>
      <Match when={route().name === "title"}>
        <TitleScreen geo={geo()} board={titleBoard} />
      </Match>
      <Match when={route().name === "yfory" && !narrow()}>
        <Ready>
          <Show when={Game} fallback={<Framed><NotReady /></Framed>}>
            <ErrorBoundary fallback={(e) => <Framed><Failed message={String(e?.message ?? e)} /></Framed>}>
              <Suspense fallback={<Framed><Loading /></Framed>}>
                {(() => { const G = Game!; return <G />; })()}
              </Suspense>
            </ErrorBoundary>
          </Show>
        </Ready>
      </Match>
      <Match when={route().name === "yfory" && narrow()}>
        <Framed><PhoneNotice game /></Framed>
      </Match>
      <Match when={route().name === "bwrdd"}>
        {/* the board loads its own code and data beside the map's, and says when it is waiting */}
        <Show when={modelStatus() !== "error"} fallback={<Framed><Failed message={modelError() ?? ""} /></Framed>}>
          <Suspense fallback={<Loading />}><Board /></Suspense>
        </Show>
      </Match>
      <Match when={route().name === "heddiw"}>
        <Framed atlas slot={<HeddiwSlot />}>
          <Show when={narrow()}><PhoneNotice /></Show>
          <Ready>
            <Suspense fallback={<Loading />}>
              <Atlas model={model()!} geo={geo()!} selected={route().parts[0] ?? null} />
            </Suspense>
          </Ready>
        </Framed>
      </Match>
      <Match when={route().name === "llyfr"}>
        <Framed book>
          <Ready>
            <Suspense fallback={<Loading />}>
              <Book model={model()!} parts={route().parts} />
            </Suspense>
          </Ready>
        </Framed>
      </Match>
    </Switch>
  );
}

/** The slot in Heddiw: a small folded-map mark and two quiet lines, so the map stays the loud thing. */
function HeddiwSlot(): JSX.Element {
  return (
    <>
      <span class="topbar-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20Z M9 4v13.5 M15 6.5V20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
        </svg>
      </span>
      <span class="topbar-yearnote">
        <b>{t("shell.heddiw.line1")}</b>
        <span>{t("shell.heddiw.line2")}</span>
      </span>
    </>
  );
}

function Framed(props: { children: JSX.Element; slot?: JSX.Element; atlas?: boolean; book?: boolean }): JSX.Element {
  return (
    <div class="frame" classList={{ "frame-atlas": !!props.atlas, "frame-book": !!props.book }}>
      <TopBar slot={props.slot} />
      <div class="frame-main" id="main">{props.children}</div>
    </div>
  );
}

function Ready(props: { children: JSX.Element }): JSX.Element {
  return (
    <Switch fallback={<Loading />}>
      <Match when={modelStatus() === "error"}>
        <Failed message={modelError() ?? ""} />
      </Match>
      <Match when={modelStatus() === "ready" && model() && geo()}>{props.children}</Match>
    </Switch>
  );
}

function Loading(): JSX.Element {
  return <p class="loading small" role="status">{t("shell.loading")}</p>;
}

function Failed(props: { message: string }): JSX.Element {
  return (
    <PaperSheet class="notice-sheet" role="alert">
      <h2 class="t-2">{t("shell.error.title")}</h2>
      <p class="story-small">{t("shell.error.body")}</p>
      <p class="small">{props.message}</p>
      <StampButton onClick={() => location.reload()}>{t("shell.error.retry")}</StampButton>
    </PaperSheet>
  );
}

function NotReady(): JSX.Element {
  return (
    <PaperSheet class="notice-sheet">
      <h2 class="t-2">{t("shell.yfory.notReadyTitle")}</h2>
      <p class="story-small">{t("shell.yfory.notReadyBody")}</p>
      <TabButton onClick={() => navigate("#/heddiw")}>{t("shell.title.explore")}</TabButton>
    </PaperSheet>
  );
}

/** Under 900 px wide: a polite notice; the atlas still works below it. */
function PhoneNotice(props: { game?: boolean }): JSX.Element {
  return (
    <PaperSheet class="phone-notice" role="note" data-testid="phone-notice">
      <p class="t-3">{t("shell.phone.title")}</p>
      <p class="story-small">{t(props.game ? "shell.phone.game" : "shell.phone.atlas")}</p>
      <Show when={props.game}>
        <TabButton onClick={() => navigate("#/heddiw")}>{t("shell.title.explore")}</TabButton>
      </Show>
    </PaperSheet>
  );
}
