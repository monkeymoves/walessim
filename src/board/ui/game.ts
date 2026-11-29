/**
 * One game of the board as the screens hold it: the model, the state, what is on screen, what is
 * selected, the clock (./clock/session.ts) and the save. Created once per mount of the route and
 * shared through `useGame()`.
 *
 * The save is the run code (the board, the game number, the start, the step reached and the log)
 * under the board's own key prefix (`etifeddiaeth.board.v2.southeast.`), set and removed singly,
 * never cleared. Keys saved before boards move under it first (saves.ts).
 * Replaying it gives the same state, and the reports for the time line and the ticker.
 *
 * Leaving the board for another page saves the step you are at (cold playtest 10, must fix 14:
 * the start page offered an older save). Leaving for the rule book (from a Why? or a source) and
 * coming back in the same visit puts you straight back in that game at that step.
 */
import { batch, createContext, createMemo, createSignal, onCleanup, useContext } from "solid-js";
import type { Action, BoardModel, BoardState, CouncilCode, MeasureId, StartId, WhyTarget } from "../engine/api";
import * as eng from "../engine/api";
import { createClock } from "./clock/session";
import { replayWithReports } from "./clock/replay";
import { boardRules } from "../../ui/book/board/overrides";
import { gameOverrides, rulesModel } from "./ruleChanges";
import { moveOldSaves } from "./saves";
import { endedKey, PICKED_KEY, runKey as runKeyOf } from "./saveKeys";

export type Screen = "start" | "board" | "end";
export type ColourBy = MeasureId | "backing" | "behind" | "none";
export type Sheet = null | "build" | "tree" | "laws" | "settings";

/** The run code of the game left for another page in this visit, to come straight back to. */
let leftFor: string | null = null;

export const store = {
  get(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, v: string): void { try { localStorage.setItem(key, v); } catch { /* storage blocked */ } },
  remove(key: string): void { try { localStorage.removeItem(key); } catch { /* storage blocked */ } },
};

export function createGame(model: BoardModel) {
  moveOldSaves(model.game.save_key);
  const runKey = runKeyOf(model.game.save_key);
  const endedAt = endedKey(model.game.save_key);
  const guideKey = `${model.game.save_key}guide`;

  const [state, setState] = createSignal<BoardState | null>(null);
  const [screen, setScreen] = createSignal<Screen>("start");
  const [selected, setSelectedSignal] = createSignal<CouncilCode | null>(null);
  const [colourBy, setColourBy] = createSignal<ColourBy>("work");
  const [sheet, setSheetSignal] = createSignal<Sheet>(null);
  const [hover, setHover] = createSignal<Action | null>(null);
  const [whyAt, setWhyAt] = createSignal<WhyTarget | null>(null);
  /** The map group the map is zoomed to (All Wales: v3-wales.md section 2), or null for the whole board. */
  const [focusGroup, setFocusGroup] = createSignal<string | null>(null);
  /** A place visit open on screen (package 12 draws it), by place id. */
  const [visit, setVisit] = createSignal<string | null>(null);
  /** A warned event opened from the time line, by event id. */
  const [warning, setWarningSignal] = createSignal<string | null>(null);
  /** Open a warning (or close it with null). An opened warning is read, so its pinned slip goes. */
  const setWarning = (event: string | null) => batch(() => {
    if (event) clock.read(event);
    setWarningSignal(event);
  });
  /** A past term opened from the time line. */
  const [termOpen, setTermOpen] = createSignal<number | null>(null);
  const [litLink, setLitLink] = createSignal<string | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [guide, setGuide] = createSignal<number>(store.get(guideKey) === "done" ? -1 : 0);

  const save = (s: BoardState) => {
    try { store.set(runKey, eng.encodeRun(s)); } catch (e) { console.warn("board: could not save", e); }
    if (s.phase === "ended") store.set(endedAt, "1");
    else store.remove(endedAt);
  };

  /**
   * The build menu belongs to the selected council: closing the council closes the menu, so no
   * menu is left open that nothing draws (it held the clock for minutes, playtest 8 must fix 2).
   * Leaving the build menu drops the project being pointed at, so the top strip never shows a
   * stale "left if you build it" (must fix 16).
   */
  const setSelected = (code: CouncilCode | null) => batch(() => {
    setSelectedSignal(code);
    if (code === null && sheet() === "build") { setSheetSignal(null); setHover(null); }
  });
  const setSheet = (next: Sheet) => batch(() => {
    if (next !== "build") setHover(null);
    setSheetSignal(next);
  });

  const clock = createClock(model, {
    state, setState, save,
    open: () => {
      const n = termOpen();
      return {
        sheet: sheet(), selected: selected() !== null, why: whyAt() !== null, visit: visit() !== null,
        warning: warning() !== null, term: n !== null && !!clock.terms()[n],
      };
    },
    select: (code) => setSelected(code),
    onEnded: () => { batch(() => { setSheet(null); setWhyAt(null); setScreen("end"); }); },
    onError: (m) => setError(m),
    store,
  });

  /** Bumped when a game starts or is thrown away, so the start screen reads the save again. */
  const [saveVersion, setSaveVersion] = createSignal(0);
  /** A saved game for this model, if its code still replays. */
  const savedRun = createMemo((): BoardState | null => {
    saveVersion();
    const code = store.get(runKey);
    if (!code) return null;
    try { return eng.decodeRun(model, code); } catch { return null; }
  });

  const preview = createMemo(() => {
    const s = state(), a = hover();
    if (!s || !a) return null;
    try { return eng.preview(model, s, a); } catch { return null; }
  });

  const forecast = createMemo(() => {
    const s = state();
    if (!s || s.phase === "ended") return null;
    try { return eng.forecast(model, s); } catch (e) { console.warn(e); return null; }
  });

  /** The game's own changed rules applied, so every screen reads the values it plays on (./ruleChanges.ts). */
  const rules = createMemo(() => rulesModel(model, gameOverrides(state())));

  const closeAll = () => { setSheet(null); setWhyAt(null); setWarning(null); setTermOpen(null); setHover(null); };

  function start(gameNumber: number | string, startId: StartId): void {
    // a new game takes the rules as they stand in the rule book, and keeps them (./ruleChanges.ts)
    const s = eng.newBoard(model, gameNumber, startId, boardRules.paramOverrides());
    // a new game starts at the default speed (cold playtest 9: Fast carried over from the last game)
    batch(() => { setState(s); clock.freshGame(); setScreen("board"); setSelected(null); setFocusGroup(null); closeAll(); });
    save(s);
    rememberBoard(model.game.board);
    setSaveVersion((n) => n + 1);
  }

  function resume(): boolean {
    const saved = savedRun();
    if (!saved) return false;
    try {
      const out = replayWithReports(model, saved.gameNumber, saved.start, saved.log, saved.step, saved.rules);
      batch(() => { setState(out.state); clock.restore(out.reports); setScreen(out.state.phase === "ended" ? "end" : "board"); setFocusGroup(null); closeAll(); });
      rememberBoard(model.game.board);
      return true;
    } catch (e) {
      console.warn("board: the saved game could not be replayed", e);
      store.remove(runKey);
      store.remove(endedAt);
      return false;
    }
  }

  function act(a: Action): boolean {
    const s = state();
    if (!s) return false;
    try {
      const next = eng.act(model, s, a);
      batch(() => { setState(next); setHover(null); setError(null); });
      save(next);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    }
  }

  function newGame(): void {
    store.remove(runKey);
    store.remove(endedAt);
    batch(() => { setState(null); clock.restore([]); setSelected(null); closeAll(); setScreen("start"); setSaveVersion((n) => n + 1); });
  }

  /** Move the guide to note `n`, or end it (-1, remembered in this browser). */
  function guideTo(n: number): void {
    if (n < 0) { setGuide(-1); store.set(guideKey, "done"); }
    else setGuide(n);
  }

  // leaving the board: save the step reached; for the rule book (a Why? or a source), remember to
  // come straight back to it. Home and the title still lead to the start page and its Carry on.
  const leave = () => {
    const s = state();
    if (!s || screen() !== "board") return;
    save(s);
    if (typeof location !== "undefined" && location.hash.startsWith("#/llyfr")) leftFor = eng.encodeRun(s);
  };
  onCleanup(leave);
  if (typeof window !== "undefined") {
    const hide = () => { const s = state(); if (s) save(s); };
    window.addEventListener("pagehide", hide);
    onCleanup(() => window.removeEventListener("pagehide", hide));
  }
  if (leftFor !== null && store.get(runKey) === leftFor) {
    leftFor = null;
    resume();
  }
  leftFor = null;

  return {
    /** The board's model with this game's changed rules applied: what every screen reads. */
    get model(): BoardModel { return rules(); },
    /** The board's model as built, the default rules: for the start screen and saves. */
    baseModel: model,
    focusGroup, setFocusGroup,
    state, screen, setScreen, selected, setSelected, colourBy, setColourBy, sheet, setSheet, hover, setHover,
    preview, forecast, whyAt, setWhyAt, visit, setVisit, warning, setWarning, termOpen, setTermOpen, litLink, setLitLink,
    error, setError, guide, guideTo, savedRun, clock, closeAll,
    start, resume, act, newGame,
  };
}

export type Game = ReturnType<typeof createGame>;

function rememberBoard(id: string): void { store.set(PICKED_KEY, id); }

export const GameContext = createContext<Game>();

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error("useGame outside the board");
  return g;
}
