/**
 * The Next line (NextLine.tsx and nextWords.ts, playtest 11 fun fix) over whole bot games on every board: it always
 * names one move, in both languages, in short sentences, and the move is the strongest road's
 * nearest gate, an open keystone, or the council furthest behind. The full purse no longer stops
 * the clock by default except on All Wales, once a game; the Next line leads with coins piled up.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

// All Wales games share each build across its part of Wales (rule S5, ADR 0019), so they take longer
vi.setConfig({ testTimeout: 60_000 });
import { setLang } from "../../i18n";
import type { BoardModel, BoardState } from "../engine/api";
import { act, advance, newBoard, options, stepsOf } from "../engine/api";
import { acceptBoardModel } from "../model";
import { branchPath, gateLeft, nextGate, strongestRoad } from "./branchPath";
import { defaultPrefs } from "./clock/prefs";
import { behindCouncil, coinsIdle, IDLE_SHARE, nextMove } from "./nextWords";
import { statesForTest } from "./testStates";
import { winLever } from "./backingHolds";
import { nextElectionYear } from "./electionTargets";
import { nameIdsFrom, projectName } from "./words";
import { councilMean as councilMeanOf } from "./mapLinks";
import { BOARD_IDS } from "../boardIds";

const root = join(__dirname, "..", "..", "..");
const realPath = (board: string) => join(root, "public", `board-model.${board}.json`);
const BOARDS = BOARD_IDS.filter((b) => existsSync(realPath(b)));

/** A player who keeps to one branch: builds its cheapest project every other year. */
function focused(model: BoardModel, gameNumber: number, branch: string): BoardState[] {
  let s = newBoard(model, gameNumber, model.starts[0]!.id);
  const out: BoardState[] = [s];
  for (let year = 0; year < 40 && s.phase !== "ended"; year++) {
    for (const kind of ["respond", "visit", "deal"] as const) {
      const o = options(model, s).find((x) => x.allowed && x.action.kind === kind);
      if (o) s = act(model, s, o.action);
    }
    if (year % 2 === 0) {
      const b = options(model, s).filter((x) => x.allowed && x.action.kind === "build" && x.branch === branch).sort((x, y) => x.cost - y.cost)[0];
      if (b) s = act(model, s, b.action);
    }
    out.push(s);
    if (s.phase === "play") s = advance(model, s, { maxSteps: stepsOf(model, 1) }).state;
  }
  return out;
}

describe.each(BOARDS)("the Next line, on %s", (board) => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(realPath(board), "utf8")));
  nameIdsFrom(model);
  const states = [...statesForTest(model, 2026), ...model.branches.flatMap((b, i) => focused(model, 300 + i, b.id))].filter((s) => s.phase !== "ended");
  afterAll(() => setLang("en"));

  it("stops the clock for a full purse by default on All Wales only (check to 2034, blocker 2)", () => {
    expect(defaultPrefs(model, false).stops.purse_full).toBe(board === "wales");
  });

  it("leads with the idle coins once they reach the idle share of the purse, and only then", () => {
    setLang("en");
    const purse = model.rules.find((r) => r.id === "B1")!.params["purse_max"]!.default;
    let idle = 0;
    for (const s of states) {
      const line = nextMove(model, s).words, coins = Math.floor(s.coins);
      expect(IDLE_SHARE).toBeLessThan(0.5);
      expect(coinsIdle(model, s.coins)).toBe(coins >= purse * IDLE_SHARE);
      if (coinsIdle(model, s.coins)) { idle++; expect(line.startsWith(`${coins} coins idle: open a council and press Build`), line).toBe(true); }
      else expect(line).not.toContain("idle");
    }
    expect(idle).toBeGreaterThan(0);
  });

  it("never names a council behind while a build is under way or just working there (hour recheck, blocker 5)", () => {
    let skipped = 0;
    for (const s of states) {
      const lately = new Set(s.projects.filter((p) => p.site.council && (p.status === "building" || p.readyStep >= s.step - stepsOf(model, 4))).map((p) => p.site.council!));
      const c = behindCouncil(model, s)!;
      if (lately.size < model.game.councils.length) expect(lately.has(c), c).toBe(false);
      const lowest = [...model.game.councils].sort((a, b) => councilMeanOf(s, a) - councilMeanOf(s, b))[0]!;
      if (lowest !== c) skipped++;
    }
    expect(skipped).toBeGreaterThan(0);
  });

  it("leads with the build that wins the next election whenever you would lose it now (the hour round)", () => {
    setLang("en");
    let levers = 0;
    for (const s of states) {
      const lever = nextElectionYear(model, s) === null ? null : winLever(model, s);
      const move = nextMove(model, s);
      if (!lever) { expect(move.words).not.toContain("To win the"); continue; }
      levers++;
      expect(move.words.toLowerCase()).toContain(`to win the ${nextElectionYear(model, s)} election, build ${projectName(model, lever.build.project)} in `.toLowerCase());
      expect(move.council).toBe(lever.code);
    }
    expect(levers).toBeGreaterThan(0);
  });

  it("picks an open keystone first, else the most started road with a gate still to start, else nothing", () => {
    let gates = 0;
    for (const s of states) {
      const road = strongestRoad(model, s);
      const paths = model.branches.map((b) => branchPath(model, s, b)).filter((p) => p.keystoneAt === "none");
      if (!road) {
        expect(paths.every((p) => { const g = nextGate(p); return g ? gateLeft(g) === 0 || g.working + g.building === 0 : s.step > p.lastStart; })).toBe(true);
        continue;
      }
      if (!road.gate) { expect(s.step).toBeLessThanOrEqual(road.path.lastStart); continue; }
      gates++;
      expect(gateLeft(road.gate)).toBeGreaterThan(0);
      const started = road.gate.working + road.gate.building;
      for (const p of paths) {
        const g = nextGate(p);
        if (g && gateLeft(g) > 0) expect(g.working + g.building).toBeLessThanOrEqual(started);
      }
    }
    // the focused players do reach a gate on the way: the line is not always the fallback
    expect(gates).toBeGreaterThan(10);
  });

  it("always says one move, with the coins when there are any, in short sentences and both languages", () => {
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      for (const s of states) {
        const line = nextMove(model, s).words;
        expect(line).not.toMatch(/\{\w+\}|undefined|null|NaN/);
        expect(line).not.toMatch(/[\u2013\u2014]/);
        for (const sentence of line.split(/(?<=\.)\s+/)) expect(sentence.split(/\s+/).length, sentence).toBeLessThan(18);
        if (Math.floor(s.coins) >= 1) expect(line).toContain(String(Math.floor(s.coins)));
        if (!strongestRoad(model, s)) expect(behindCouncil(model, s)).not.toBeNull();
      }
    }
  });
});
