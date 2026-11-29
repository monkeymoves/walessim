// The title screen. The paper Wales of 2026 settles onto the board; the name in Besley 800;
// the hook; the ways in (./homeWays.ts: the game on the map first, the four-year turns game as
// the other way to play, Carry on only for a saved game); and along the foot, the generation from
// 2026 to a sealed letter in 2050. The sheet, the map and the time strip each have their own place
// in a grid, so none covers another at any size. Touching any authority opens it in the atlas.
import { createResource, createSignal, For, onCleanup, Show, type JSX } from "solid-js";
import { lang, pick, t, textOf } from "../../i18n";
import type { HoverInfo, PaperMap, WalesGeo } from "../../map";
import { MapView } from "../atlas/MapView";
import "../atlas/atlas.css";
import { Icon, LangToggle, StampButton, TabButton, TipSlip } from "../parts";
import { homeWays, type Way } from "./homeWays";
import { navigate } from "./router";
import { hasSavedGame } from "./saves";
import { useNarrow } from "./viewport";
import type { Text } from "../../model/schema";

const TICKS = [2026, 2030, 2034, 2038, 2042, 2046, 2050];

/** What the title asks of the board, given by App.tsx so the title loads none of the board's code. */
export interface TitleBoard {
  /** A board's name, from the list of boards. */
  name: (id: string) => Promise<Text | null>;
  /** Fetch what the board's start needs, so Play opens it at once. */
  warm: () => Promise<void>;
  /** The board with a game still in play that #/bwrdd would carry on, or null. */
  saved: () => string | null;
}

/** Warm the board once a visit, when the browser is idle, unless the visitor asks to save data. */
let warmed = false;
function warmWhenIdle(warm: () => Promise<void>): void {
  if (warmed) return;
  warmed = true;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const go = () => { void warm(); };
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

export function TitleScreen(props: { geo: WalesGeo | null; board: TitleBoard }): JSX.Element {
  const narrow = useNarrow();
  let sheet!: HTMLElement;
  const [hover, setHover] = createSignal<HoverInfo | null>(null);
  const board = props.board.saved();
  const turnsSaved = hasSavedGame();
  const ways = () => homeWays({ narrow: narrow(), boardSaved: !!board, turnsSaved });
  // the saved board's name, from the list of boards, only when there is one to name
  const [boardName] = createResource(() => board, (id) => props.board.name(id).catch(() => null));
  /** The line beside a way; a saved board's names its board once the list of boards is in. */
  const note = (w: Way): string => {
    if (w.id !== "bwrdd" || !board) return t(w.note);
    const name = boardName();
    return name ? t(w.note, { board: pick(name) }) : t("shell.title.savedNote");
  };
  const ready = (m: PaperMap) => {
    // on a big screen Wales sits to the right of the sheet, clear of it
    m.setPadding({ left: narrow() ? 12 : (sheet?.getBoundingClientRect().right ?? 630) + 24, right: 40, top: 24, bottom: 24 });
    const offs = [
      m.on("hover", (_c, info) => setHover(info)),
      m.on("select", (code) => { if (code) navigate(`#/heddiw/${code}`); }),
    ];
    onCleanup(() => offs.forEach((f) => f()));
    // the board is not played on a phone, so a phone never fetches it
    if (!narrow()) warmWhenIdle(props.board.warm);
  };
  return (
    <div class="title" classList={{ narrow: narrow() }}>
      <Show when={props.geo}>
        <MapView geo={props.geo!} ariaLabel={t("shell.title.mapAria")} onReady={ready} class="title-map" />
      </Show>
      <Show when={hover()}>
        <TipSlip heading={lang() === "cy" ? hover()!.cy : hover()!.en} class="maptip" style={{ left: `${hover()!.px + 14}px`, top: `${hover()!.py + 16}px` }}>
          {t("shell.title.touch")}
        </TipSlip>
      </Show>

      <main class="title-sheet sheet" aria-labelledby="title-name" ref={sheet}>
        <div class="title-lang"><LangToggle /></div>
        <h1 class="t-poster title-name" id="title-name" lang="cy">Etifeddiaeth</h1>
        {/* in Cymraeg the subtitle is Welsh only (cold playtest 6) */}
        <p class="title-sub">
          <span lang="cy">{pick(textOf("shell.subtitle"), "cy")}</span>
          <Show when={lang() === "en"}><span lang="en">{pick(textOf("shell.subtitle"), "en")}</span></Show>
        </p>
        <p class="title-hook story">{t("shell.title.hook")}</p>
        <Show when={narrow()}>
          <p class="title-phone story-small" role="note" data-testid="title-phone">{t("shell.title.phone")}</p>
        </Show>
        <ul class="title-ways">
          <For each={ways()}>
            {(w) => (
              <li classList={{ "title-way-main": w.main }} data-way={w.id}>
                <Show when={w.main} fallback={<TabButton onClick={() => navigate(w.href)} data-testid={`way-${w.id}`}>{t(w.label)}</TabButton>}>
                  <StampButton onClick={() => navigate(w.href)} data-testid={`way-${w.id}`}>{t(w.label)}</StampButton>
                </Show>
                <span class="small">{note(w)}</span>
              </li>
            )}
          </For>
        </ul>
        <p class="title-honest small">{t("shell.title.honest")}</p>
      </main>

      <div class="title-line strip" aria-label={t("shell.title.lineAria")} role="img">
        <div class="tl-heddiw"><span class="tl-era print">{t("play2.era.heddiw")}</span></div>
        <div class="tl-yfory"><span class="tl-era print">{t("play2.era.yfory")}</span></div>
        <For each={TICKS}>
          {(y, i) => (
            <span class="tl-tick small data" style={{ left: `calc(var(--tl-start) + (100% - var(--tl-start) - var(--tl-end)) * ${i() / (TICKS.length - 1)})` }}>{y}</span>
          )}
        </For>
        <span class="tl-now" aria-hidden="true" />
        <span class="tl-letter" aria-hidden="true">
          <Icon name="envelope" size={30} />
        </span>
        <span class="tl-letter-note small">{t("shell.title.letter")}</span>
      </div>
      <p class="title-foot small">{t("shell.title.attribution")} <a class="inklink" href="#/llyfr/attributions">{t("shell.title.sources")}</a></p>
    </div>
  );
}
