// Saved All Wales games for specs that need a board past the opening: laws open only after the first
// election and visits only from 2027 (model/board/game.yaml `law_changes_first_term`, `visits_from_year`),
// so a spec about either starts from a run code the engine plays here, not from 2026.
import { existsSync, readFileSync } from "fs";
import { expect, type Page } from "@playwright/test";
import { act, encodeRun, newBoard, options, tick, type BoardModel, type BoardState } from "../../src/board/engine/api";
import { acceptBoardModel } from "../../src/board/model";
import { freshBoard, keyOf, type Fresh } from "./board-fresh";

/** The All Wales model the preview serves (as board-fresh.ts finds the built files). */
export function walesModel(): BoardModel {
  const dir = process.env["E2E_DIST"] ?? (existsSync(new URL("../../dist/boards.json", import.meta.url)) ? new URL("../../dist/", import.meta.url).pathname : new URL("../../public/", import.meta.url).pathname);
  return acceptBoardModel(JSON.parse(readFileSync(`${dir.replace(/\/$/, "")}/board-model.wales.json`, "utf8")));
}

/** Answer any waiting event with its first allowed answer. */
function answered(model: BoardModel, s: BoardState): BoardState {
  while (s.phase === "respond") s = act(model, s, options(model, s).find((o) => o.allowed && o.action.kind === "respond")!.action);
  return s;
}

/**
 * Nothing built, every start and game number tried in turn, up to the first election. `lost` picks
 * a game that loses it (the run code is one season before, so the spec sees the election) or wins it
 * (the run code is just after, with nothing waiting).
 */
export function firstElection(lost: boolean): string {
  const model = walesModel();
  for (let g = 1; g < 200; g++) {
    for (const start of model.starts) {
      let s = newBoard(model, g, start.id);
      for (let i = 0; i < model.game.steps && s.phase !== "ended"; i++) {
        s = answered(model, s);
        const r = tick(model, s);
        if (r.report.stops.some((x) => x.kind === "election")) {
          const isLost = r.state.pending.some((p) => p.kind === "deal");
          if (lost && isLost && r.state.phase === "play") return encodeRun(s);
          if (!lost && !isLost && r.state.phase === "play") return encodeRun(r.state);
          break;
        }
        s = r.state;
      }
    }
  }
  throw new Error(`no game ${lost ? "loses" : "wins"} its first election with nothing built`);
}

/** A fresh All Wales board resumed from `run` (a run code), with these settings. */
export async function resumeBoard(page: Page, run: string, f: Fresh = {}): Promise<void> {
  await freshBoard(page, { board: "wales", ...f, go: undefined });
  await page.evaluate(({ k, run }) => localStorage.setItem(k, run), { k: `${keyOf("wales")}run`, run });
  await page.reload();
  await page.getByTestId("bw-resume").click();
  await expect(page.getByTestId("bw-clock")).toBeVisible({ timeout: 30_000 });
}
