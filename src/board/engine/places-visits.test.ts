/**
 * Luke's notes, item 4: place visits repeated, and gave no clue how they went. On every board, over
 * whole games: no place is visited twice, a game never holds more than `game.visits_max` visits
 * (made and on offer), a careful player who takes every visit is offered at most that many, and a
 * visit's result card reads the very numbers the engine applied.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { playGame, random, reactive, realEngine, startFor, type BoardEngine } from "./bots";
import { pickVisit } from "./bots-common";
import { siteCouncils } from "./conditions";
import { projectGradeFactor } from "./held";
import { gradeBacking, mayOfferVisit, placesVisited, visitsLeft } from "./places";
import { stepOfYear, yearOfStep } from "./time";
import { visitResult } from "./visit-result";
import type { Action, BoardModel, BoardState, PlaceId } from "./types";
import { BOARD_IDS } from "../boardIds";

/** Every board, with how many game numbers each bot plays there (All Wales games take longer). */
const BOARDS: [string, number][] = BOARD_IDS.map((b) => [b, b === "wales" ? 3 : 10]);

const openVisits = (s: BoardState): PlaceId[] => s.pending.flatMap((p) => (p.kind === "visit" ? [p.place] : []));

/** The real engine, checking the visit rules on every state it hands back, and counting each new offer. */
function watched(model: BoardModel, offers: PlaceId[]): BoardEngine {
  const check = (s: BoardState, was: BoardState | null): BoardState => {
    const made = placesVisited(s);
    expect(new Set(made).size, `a place visited twice: ${made.join(", ")}`).toBe(made.length);
    expect(made.length + openVisits(s).length, "visits made and on offer").toBeLessThanOrEqual(model.game.visits_max);
    for (const p of openVisits(s)) expect(made, `${p} offered again after its visit`).not.toContain(p);
    const before = new Set(was ? openVisits(was) : []);
    const fresh = openVisits(s).filter((p) => !before.has(p));
    if (fresh.length > 0) expect(yearOfStep(model, s.step), `${fresh.join(", ")} offered before ${model.game.visits_from_year}`).toBeGreaterThanOrEqual(model.game.visits_from_year);
    offers.push(...fresh);
    return s;
  };
  return {
    newBoard: (m, g, start) => check(realEngine.newBoard(m, g, start), null),
    options: realEngine.options,
    act: (m, s, a) => check(realEngine.act(m, s, a), s),
    advance: (m, s, o) => {
      const out = realEngine.advance(m, s, o);
      return { ...out, state: check(out.state, s) };
    },
  };
}

/** A visit as the engine made it: the state before, the state after, and the action. */
interface VisitMade { before: BoardState; after: BoardState; action: Extract<Action, { kind: "visit" }> }

describe.each(BOARDS)("place visits on %s", (board, games) => {
  let model: BoardModel;
  beforeAll(() => {
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  });

  /**
   * Reactive's games 1 to `games`, played once through the watched engine and shared by the tests
   * that read them: each game's end, its new offers, and every visit it made.
   */
  let reactiveGames: { g: number; end: BoardState; offers: PlaceId[]; visits: VisitMade[] }[] | undefined;
  const playedByReactive = () => (reactiveGames ??= Array.from({ length: games }, (_, i) => {
    const g = i + 1;
    const offers: PlaceId[] = [];
    const visits: VisitMade[] = [];
    const engine = watched(model, offers);
    const end = playGame(model, reactive, g, startFor(model, g), {
      ...engine,
      act: (m, s, a) => {
        const after = engine.act(m, s, a);
        if (a.kind === "visit") visits.push({ before: s, after, action: a });
        return after;
      },
    });
    return { g, end, offers, visits };
  }));

  it("the game rule: six visits a game, and at least four places on the board (a board with fewer places than six visits them all)", () => {
    expect(model.game.visits_max).toBe(6);
    expect(new Set(model.places.map((p) => p.council)).size).toBeGreaterThanOrEqual(4);
  });

  it("whole games: no place twice, never more than the visits a game, and never more offered, each place once", () => {
    for (const { g, end, offers } of playedByReactive()) {
      expect(placesVisited(end).length, `game ${g}`).toBeLessThanOrEqual(model.game.visits_max);
      expect(offers.length, `game ${g}: offers ${offers.join(", ")}`).toBeLessThanOrEqual(model.game.visits_max);
      expect(new Set(offers).size, `game ${g}: a place offered twice`).toBe(offers.length);
    }
  }, 300_000);

  it("whole games where no visit is taken: the offers stay open, the visits a game at most, each place once", () => {
    for (let g = 1; g <= Math.min(games, 4); g++) {
      const offers: PlaceId[] = [];
      const end = playGame(model, random, g, startFor(model, g), watched(model, offers));
      expect(placesVisited(end)).toEqual([]);
      expect(offers.length, `game ${g}`).toBeGreaterThan(0);
      expect(offers.length, `game ${g}: offers ${offers.join(", ")}`).toBeLessThanOrEqual(model.game.visits_max);
      expect(new Set(offers).size, `game ${g}: a place offered twice`).toBe(offers.length);
      expect(openVisits(end), `game ${g}: every offer still open at the end`).toEqual(offers);
    }
  }, 300_000);

  it("the result card's numbers are the engine's: grade, the project's factor there, and backing in the council", () => {
    let checked = 0;
    for (const { g, visits } of playedByReactive()) {
      if (checked >= 3) break;
      for (const { before: s, after, action: a } of visits) {
        const m = model;
        const r = visitResult(m, s, after, a)!;
        expect(r, `game ${g}`).not.toBeNull();
        const place = m.places.find((p) => p.id === a.place)!;
        const ledger = after.ledger.slice(s.ledger.length).filter((c) => c.cause.kind === "visit");
        for (const c of ledger) expect(c.cause.kind === "visit" && c.cause.grade).toBe(r.grade);
        const backingNow = after.councils[place.council]!.backing;
        expect(r.backing.now).toBe(backingNow);
        expect(r.backing.delta).toBeCloseTo(backingNow - s.councils[place.council]!.backing, 4);
        const option = place.options?.find((o) => o.id === a.picks[0]);
        const optionBacking = option?.effects.some((e) => e.kind === "backing") ?? false;
        if (!optionBacking && backingNow > 1 && backingNow < 9) expect(r.backing.delta).toBeCloseTo(gradeBacking(m, r.grade), 4);
        if (r.project) {
          const p = after.projects.find((x) => x.project === r.project!.id && siteCouncils(m, x).includes(place.council))!;
          expect(p.grade).toBe(r.grade);
          expect(r.project.factor).toBe(projectGradeFactor(m, p));
        }
        for (const c of r.changes) expect(c.delta).not.toBe(0);
        expect(mayOfferVisit(m, after, a.place)).toBe(false);
      }
      if (visits.length > 0) checked++;
    }
    expect(checked).toBeGreaterThan(0);
  }, 300_000);

  // the fun round: the first year is for building, so no place is offered before 2027 (plateau round)
  it("offers no place before visits_from_year, and the same place from then on", () => {
    expect(model.game.visits_from_year).toBe(2027);
    const fresh = realEngine.newBoard(model, 1, startFor(model, 1));
    const place = model.places[0]!;
    const opens = stepOfYear(model, model.game.visits_from_year);
    expect(mayOfferVisit(model, { ...fresh, step: opens - 1 }, place.id)).toBe(false);
    expect(mayOfferVisit(model, { ...fresh, step: opens }, place.id)).toBe(true);
  });

  it("a build made before visits open offers its place the day they open (regions round: a 2026 build never did)", () => {
    const s = { ...realEngine.newBoard(model, 1, startFor(model, 1)), coins: 99 };
    // the first place with a build open at the start, in its own council, that offers it
    const pairs = model.places.flatMap((pl) => realEngine.options(model, s)
      .filter((o) => o.blockers.length === 0 && o.action.kind === "build" && "council" in o.action.site && o.action.site.council === pl.council && (pl.offered_by.projects ?? []).includes(o.action.project))
      .map((o) => ({ place: pl, action: o.action })));
    expect(pairs.length, "a place some opening build offers").toBeGreaterThan(0);
    const { place, action } = pairs[0]!;
    const built = realEngine.act(model, s, action);
    expect(openVisits(built)).toEqual([]);
    let now = built;
    const opens = stepOfYear(model, model.game.visits_from_year);
    for (let i = 0; i < 200 && now.step < opens && now.phase !== "ended"; i++) {
      // an event asking for an answer gets the first one
      const answer = realEngine.options(model, now).find((o) => o.action.kind === "respond");
      now = answer ? realEngine.act(model, now, answer.action) : realEngine.advance(model, now, { maxSteps: 1, light: true }).state;
    }
    expect(now.step).toBe(opens);
    expect(openVisits(now)).toContain(place.id);
  });

  it("a visit made, the place is spent: it is never offered again, and one fewer visit is left", () => {
    const fresh = { ...realEngine.newBoard(model, 1, startFor(model, 1)), step: stepOfYear(model, model.game.visits_from_year) };
    expect(visitsLeft(model, fresh)).toBe(model.game.visits_max);
    const place = model.places[0]!;
    const offered: BoardState = { ...fresh, pending: [{ kind: "visit", place: place.id, council: place.council, offeredBy: { event: "test" }, since: 0 }] };
    expect(visitsLeft(model, offered)).toBe(model.game.visits_max - 1);
    expect(mayOfferVisit(model, offered, place.id)).toBe(false);
    const after = realEngine.act(model, offered, { kind: "visit", place: place.id, picks: pickVisit(model, offered, place.id, true) });
    expect(placesVisited(after)).toEqual([place.id]);
    expect(mayOfferVisit(model, after, place.id)).toBe(false);
    expect(visitsLeft(model, after)).toBe(model.game.visits_max - 1);
  });
});

