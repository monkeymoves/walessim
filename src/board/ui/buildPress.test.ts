/**
 * Pressing a build button over whole bot games (playtest 11 final check, "clicks miss"): a build
 * that may start does, and the menu's confirmation names it and the year the engine says it works;
 * a build that may not start says why (blockers.ts `buildBlockWords`, `startedWords`).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BoardModel } from "../engine/api";
import { act, options } from "../engine/api";
import { acceptBoardModel } from "../model";
import { buildBlockWords, startedWords } from "./blockers";
import { statesForTest } from "./testStates";
import { nameIdsFrom, projectName, whenWords } from "./words";
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));

describe.each(BOARDS)("A build button, on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  const states = statesForTest(model, 2031).filter((s, i) => s.phase === "play" && i % 4 === 0);

  it("confirms what started and when it works, or says why it cannot start", () => {
    let started = 0, refused = 0;
    for (const s of states) {
      for (const code of model.game.councils) {
        for (const o of options(model, s, code).filter((x) => x.action.kind === "build" || x.action.kind === "upgrade")) {
          const why = buildBlockWords(model, s, code, o.action);
          if (!o.allowed) { expect(why, o.project).toBeTruthy(); refused++; continue; }
          expect(why).toBeNull();
          const next = act(model, s, o.action);
          const said = startedWords(model, o, code);
          expect(said).toContain(projectName(model, o.project!));
          expect(said).toContain(whenWords(model, o.readyStep! + 1));
          // a new build: the year said is the year the engine records for it
          const made = next.projects.length > s.projects.length ? next.projects.find((p) => !s.projects.some((q) => q.id === p.id)) : undefined;
          if (o.action.kind === "build") expect(made?.readyStep, o.project).toBe(o.readyStep);
          expect(said).not.toMatch(/[\u2013\u2014{}]/);
          started++;
        }
      }
    }
    expect(started).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(0);
  }, 60_000);
});
