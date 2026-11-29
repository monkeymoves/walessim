/**
 * The years press on (rule E3, Luke's note 5), on the real South East board over many game
 * numbers: doing nothing costs, a hard future costs more than a kind one, the wear is recorded as
 * the years' (so Why? names it), it waits for E3 `from_year`, places with projects feel less of it,
 * and a model without the card has none.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { acceptBoardModel } from "../model/load";
import { idle } from "./bots-probes";
import { playGame, startFor } from "./bots";
import { pressureOn } from "./pressure";
import { scores } from "./score";
import { stepOfYear } from "./time";
import type { BoardModel, BoardState, FutureId, MeasureId } from "./types";
import { RULE_IDS } from "./types";

const REAL = resolve(__dirname, "../../../public/board-model.southeast.json");
const GAMES = Array.from({ length: 24 }, (_, i) => i + 1);

describe.skipIf(!existsSync(REAL))("the years press on (rule E3)", () => {
  const model: BoardModel = acceptBoardModel(JSON.parse(readFileSync(REAL, "utf8")));
  const without: BoardModel = { ...model, rules: model.rules.filter((r) => r.id !== RULE_IDS.pressure) };
  const play = (m: BoardModel, g: number) => playGame(m, idle, g, startFor(m, g));
  const change = (m: BoardModel, s: BoardState) => { const sc = scores(m, s); return sc.result - sc.start; };
  const games = GAMES.map((g) => ({ g, s: play(model, g) }));
  const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

  it("costs a game where nothing is done, more in a wet future than in quiet years", () => {
    const by = (f: FutureId) => median(games.filter((x) => x.s.future === f).map((x) => change(model, x.s)));
    expect(median(games.map((x) => change(model, x.s)))).toBeLessThan(-2);
    expect(by("wet-decades")).toBeLessThan(by("quiet-years") - 4);
    for (const { g, s } of games.slice(0, 6)) expect(change(model, s), `game ${g}`).toBeLessThan(change(without, play(without, g)));
  }, 120_000);

  it("is the years' wear in the ledger, and waits for its first year", () => {
    const from = stepOfYear(model, model.rules.find((r) => r.id === RULE_IDS.pressure)!.params.from_year!.default);
    for (const { s } of games.slice(0, 6)) {
      const wear = s.ledger.filter((c) => c.rule === RULE_IDS.pressure);
      expect(wear.length).toBeGreaterThan(0);
      for (const c of wear) {
        expect(c.cause).toEqual({ kind: "drift" });
        expect(c.step).toBeGreaterThanOrEqual(from - 1);
      }
    }
  }, 60_000);

  it("costs Backing less when people excuse more of it (P1 wear_blamed)", () => {
    const blamed = (share: number): BoardModel => ({ ...model, rules: model.rules.map((r) => (r.id === RULE_IDS.moods ? { ...r, params: { ...r.params, wear_blamed: { ...r.params.wear_blamed!, default: share } } } : r)) });
    const backing = (m: BoardModel) => median(GAMES.slice(0, 8).map((g) => {
      const s = play(m, g);
      return model.game.councils.reduce((a, c) => a + s.councils[c]!.backing, 0) / model.game.councils.length;
    }));
    expect(backing(blamed(0))).toBeGreaterThan(backing(blamed(1)));
  }, 120_000);

  it("wears a place with projects working in it less, and mends a little when the tracks are below calm", () => {
    const { s } = games.find((x) => x.s.future === "wet-decades")!;
    const code = model.game.councils[0]!;
    const at = { state: { ...s, step: stepOfYear(model, 2040) }, step: stepOfYear(model, 2040) };
    const total = (w: Partial<Record<MeasureId, number>>) => Object.values(w).reduce((a, b) => a + (b ?? 0), 0);
    const bare = total(pressureOn(model, at, code));
    const site = { council: code };
    const built = { ...at.state, projects: [0, 1, 2].map((i) => ({ id: `p${i}`, project: model.projects[i]!.id, site, status: "working", readyStep: 0 })) } as unknown as BoardState;
    expect(bare).toBeGreaterThan(0);
    expect(total(pressureOn(model, { state: built, step: at.step }, code))).toBeLessThan(bare);
    const calm = model.rules.find((r) => r.id === RULE_IDS.pressure)!.params.calm!.default;
    const still: BoardModel = { ...model, rules: model.rules.map((r) => (r.id === RULE_IDS.pressure ? { ...r, params: { ...r.params, age_per_year: { ...r.params.age_per_year!, default: 0 } } } : r)),
      futures: model.futures.map((f) => ({ ...f, tracks: { weather: f.tracks.weather.map(() => calm / 2), economy: f.tracks.economy.map(() => calm / 2), prices: f.tracks.prices.map(() => calm / 2) } })) };
    expect(total(pressureOn(still, at, code))).toBeLessThan(0);
  }, 60_000);
});
