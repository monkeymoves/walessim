// One way into a fresh board for every board spec (it replaced six near-duplicate set-ups): which
// board, no saved run, the guide and the clock lesson done, the language and the clock settings
// chosen, then optionally Start. Each board's save prefix comes from the built model (ADR 0009:
// game.yaml's prefix plus the board id), never a written key. Keys are set and removed singly,
// never cleared: other apps share this origin.
import { readFileSync, existsSync } from "fs";
import { expect, type Page } from "@playwright/test";
import { PICKED_KEY } from "../../src/board/ui/saveKeys";

/** The built files the preview serves: E2E_DIST when set, else dist/ (npm run e2e builds it), else public/. */
const BUILT = process.env["E2E_DIST"] ? `${process.env["E2E_DIST"].replace(/\/$/, "")}/` : existsSync(new URL("../../dist/boards.json", import.meta.url)) ? new URL("../../dist/", import.meta.url).pathname : new URL("../../public/", import.meta.url).pathname;
const read = (file: string): unknown => JSON.parse(readFileSync(BUILT + file, "utf8"));
const defaultModel = read("board-model.json") as { game: { save_key: string; board: string; region: { en: string } } };

/** The English name of the board a new player opens on (the first in game.yaml). */
export const DEFAULT_BOARD_NAME: string = defaultModel.game.region.en;

/** The boards the build wrote, in picker order (the first is the default). */
export const BOARDS: string[] = existsSync(BUILT + "boards.json")
  ? (read("boards.json") as { boards: { id: string }[] }).boards.map((b) => b.id)
  : [defaultModel.game.board];

/** The prefix every board shares, "etifeddiaeth.board.v2.". */
const SHARED = defaultModel.game.save_key.slice(0, -`${defaultModel.game.board}.`.length);

/** A board's save prefix, "etifeddiaeth.board.v2.wales.". */
export const keyOf = (board: string): string => `${SHARED}${board}.`;

/** The board's changed rules (src/ui/book/board/overrides.ts). */
export const BOARD_RULES_KEY = "etifeddiaeth.board.v1.overrides";

/** Every clock stop off, so a step by step game stops only for what must hold it. */
export const STOPS_OFF = { warning: false, keystone: false, tier_open: false, tipping: false, chapter: false, deal_due: false, purse_full: false, finished: false, year: false };

export interface Fresh {
  /** The board to open; the default board when left out. */
  board?: string;
  lang?: "en" | "cy";
  /** Saved settings (`stepByStep`, `holdWhileReading`, `stops` and so on); `holdWhileReading` is on unless set. */
  prefs?: Record<string, unknown>;
  /** Also forget the guide or the clock lesson (each shows again as to a newcomer) and the endings found. */
  forget?: ("guide" | "clocktaught" | "endings")[];
  /** Keep the board's changed rules (a spec about them); they are removed otherwise. */
  keepRules?: boolean;
  /** Press Start and wait for the clock: "clock" for its strip, "play" for the play button. */
  go?: "clock" | "play";
}

/** Open a fresh board. Returns the console and page errors seen from then on. */
export async function freshBoard(page: Page, f: Fresh = {}): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  const board = f.board ?? defaultModel.game.board;
  await page.goto("/#/bwrdd");
  await page.evaluate(({ key, board, picked, rulesKey, f }) => {
    for (const k of ["run", "ended", "prefs", ...(f.forget ?? [])]) localStorage.removeItem(key + k);
    if (!f.forget?.includes("guide")) localStorage.setItem(key + "guide", "done");
    if (!f.forget?.includes("clocktaught")) localStorage.setItem(key + "clocktaught", "done");
    localStorage.setItem("etifeddiaeth.v1.lang", f.lang ?? "en");
    localStorage.setItem(picked, board);
    if (!f.keepRules) localStorage.removeItem(rulesKey);
    localStorage.setItem(key + "prefs", JSON.stringify({ holdWhileReading: true, ...(f.prefs ?? {}) }));
  }, { key: keyOf(board), board, picked: PICKED_KEY, rulesKey: BOARD_RULES_KEY, f });
  await page.reload();
  await expect(page.getByTestId("board")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("bw-go")).toBeVisible({ timeout: 30_000 });
  if (f.go) {
    await page.getByTestId("bw-go").click();
    await expect(page.getByTestId(f.go === "clock" ? "bw-clock" : "bw-play")).toBeVisible({ timeout: 30_000 });
  }
  return errors;
}
