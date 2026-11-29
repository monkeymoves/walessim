// The top strip's account of the headline adds up: the change since 2026 is the headline less
// its start, what is on the way is part of it until it lands, and the words match the sign.
import { describe, expect, it } from "vitest";
import { act, advance, boardFixture, newBoard, options, RULE_IDS, scores, stepOfYear, stepsOf, yearOfStep } from "../../engine/api";
import type { BoardState } from "../../engine/api";
import { backingFall, direction, headlineIf, headway, leadsWithGap, lostAt, passedOverAhead, signedTenth, tenths, vsNothing, type Headway } from "./headway";
import { ruleParamOf } from "../rules";

const model = boardFixture();

describe("headway", () => {
  it("starts with nothing since 2026 and nothing being built", () => {
    const s = newBoard(model, 1213, model.starts[0]!.id);
    const h = headway(model, s);
    expect(h.since).toBeCloseTo(h.now - h.start, 9);
    expect(h.now).toBeCloseTo(scores(model, s).left, 9);
    if (!s.projects.some((p) => p.status === "building")) {
      expect(h.building).toBe(0);
      expect(h.buildingBy).toBeNull();
    }
  });

  it("counts a build under way until it opens, with the year it opens", () => {
    let s = newBoard(model, 1213, model.starts[0]!.id);
    expect(headway(model, s).built).toBe(false);
    const build = options(model, s).filter((o) => o.allowed && o.action.kind === "build").sort((a, b) => b.cost - a.cost)[0]!;
    const before = headway(model, s);
    const ifBuilt = headlineIf(model, s, build.action);
    s = act(model, s, build.action);
    const h = headway(model, s);
    expect(h.built).toBe(true);
    expect(ifBuilt).not.toBeNull();
    expect(ifBuilt!).toBeCloseTo(h.now, 9);
    const p = s.projects.find((x) => x.status === "building");
    if (p) {
      expect(h.building).toBeGreaterThan(0);
      // the year on the strip is never before the season the map and panel say it opens
      // (cold playtest 8 join: "open by 2027" beside a ring marked "Summer 2028")
      expect(h.buildingBy).toBeGreaterThanOrEqual(yearOfStep(model, p.readyStep + 1));
      // run until everything has landed: nothing is left on the way
      const done = advance(model, s, { maxSteps: 96, stopOn: [] }).state;
      if (done.phase === "play" && !done.projects.some((x) => x.status === "building")) {
        expect(headway(model, done).building).toBeCloseTo(0, 6);
        expect(headway(model, done).buildingBy).toBeNull();
      }
    }
    expect(h.start).toBeCloseTo(before.start, 9);
  });

  it("does not change the state it is asked about", () => {
    const s = newBoard(model, 77, model.starts[0]!.id);
    const copy = JSON.stringify(s);
    const o = options(model, s).find((x) => x.allowed && x.action.kind === "build");
    if (o) headlineIf(model, s, o.action);
    headway(model, s);
    expect(JSON.stringify(s)).toBe(copy);
  });

  it("reads a change at one decimal, so the words never contradict the number shown", () => {
    for (let c = -2; c <= 2; c += 0.01) {
      const d = direction(c);
      const shown = tenths(c);
      expect(d === "same" ? shown === 0 : d === "up" ? shown > 0 : shown < 0).toBe(true);
    }
  });

  it("reads doing nothing as the strip shows it, and leads with the gap from the first build on (fun round)", () => {
    const h = (now: number, nothing: number | null, built = true): Headway => ({ now, start: 47.8, since: now - 47.8, building: 0, buildingBy: null, nothing, built });
    expect(vsNothing(h(44.46, null))).toBeNull();
    // the difference of the two figures shown, never of the raw scores
    expect(vsNothing(h(44.46, 34.44))).toBe(10.1);
    // after a build the gap leads, ahead, level or behind
    expect(leadsWithGap(h(44.5, 34.4))).toBe(true);
    expect(leadsWithGap(h(44.5, 44.5))).toBe(true);
    expect(leadsWithGap(h(44.5, 46))).toBe(true);
    // before any build, or before doing nothing is played, the 2026 figure leads
    expect(leadsWithGap(h(44.5, 34.4, false))).toBe(false);
    expect(leadsWithGap(h(44.5, null))).toBe(false);
    expect(signedTenth(10.06)).toBe("+10.1");
    expect(signedTenth(-3)).toBe("\u22123.0");
    expect(signedTenth(0.04)).toBe("0.0");
  });
});

describe("the first fall in backing says why (must fix 9)", () => {
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  const backers = (s: BoardState) => model.game.councils.filter((c) => (s.councils[c]?.backing ?? 0) >= at).length;
  const passedFrom = model.game.first_year + ruleParamOf(model, "P3", "years", 8);

  it("names the fall against 2026 before the first election, then against the last election", () => {
    let fell = 0, fellSince = 0;
    for (const g of [1, 8, 23, 57, 99]) {
      let s = newBoard(model, g, model.starts[g % model.starts.length]!.id);
      const was = backers(s);
      for (let y = 0; y < 8 && s.phase !== "ended"; y++) {
        const answer = options(model, s).find((o) => o.allowed && (o.action.kind === "respond" || o.action.kind === "deal"));
        if (answer) { s = act(model, s, answer.action); continue; }
        const f = backingFall(model, s, backers(s));
        const last = s.election.records.at(-1);
        const then = last ? last.backers.length : was;
        if (backers(s) >= then) expect(f).toBeNull();
        else {
          if (last) fellSince++; else fell++;
          expect(f).toMatchObject({ fewer: then - backers(s), since: last?.year ?? null });
          // the note under the chip names every council that went, and only those (recheck, blocker 1)
          const was0 = last ? last.backers : model.game.councils.filter((c) => (s.history[0]!.councils[c]?.backing ?? 0) >= at);
          expect(f!.gone).toEqual(was0.filter((c) => (s.councils[c]?.backing ?? 0) < at));
          expect(f!.gone.length).toBeGreaterThanOrEqual(f!.fewer);
          // passed over (rule P3) acts only from its year
          if (f!.passed) expect(s.year).toBeGreaterThanOrEqual(passedFrom);
        }
        if (s.phase !== "play") break;
        s = advance(model, s, { maxSteps: stepsOf(model, 1) }).state;
      }
    }
    // doing nothing, backing does fall before the first election in some of these games, and after it
    expect(fell).toBeGreaterThan(0);
    expect(fellSince).toBeGreaterThan(0);
  });
});

describe("passed over is named before the count and after it (check to 2034, blocker 1)", () => {
  const at = ruleParamOf(model, "P4", "backs_at", 5);
  /** Backing rule P3 took from a council in steps [from, to), from the ledger. */
  const p3 = (s: BoardState, code: string, from: number, to: number) =>
    s.ledger.reduce((a, c) => (c.rule === RULE_IDS.passedOver && c.council === code && c.quantity === "backing" && c.step >= from && c.step < to ? a + c.delta : a), 0);
  const answered = (s: BoardState): BoardState => {
    for (let o = options(model, s).find((x) => x.allowed && (x.action.kind === "respond" || x.action.kind === "deal")); o; o = options(model, s).find((x) => x.allowed && (x.action.kind === "respond" || x.action.kind === "deal"))) s = act(model, s, o.action);
    return s;
  };

  it("warns a year ahead of the councils rule P3 will tip, as the engine then runs it, and says why at the count", () => {
    let warned = 0, named = 0;
    for (const g of [1, 8, 23, 57, 99, 140]) {
      let s = newBoard(model, g, model.starts[g % model.starts.length]!.id);
      // a build or two early, so some councils are reached and some are passed over
      const b = options(model, s).filter((o) => o.allowed && o.action.kind === "build").sort((x, y) => x.cost - y.cost)[0];
      if (b && g % 2) s = act(model, s, b.action);
      const count = stepOfYear(model, 2034);
      while (s.step < count - stepsOf(model, 1) && s.phase !== "ended") s = answered(advance(model, answered(s), { maxSteps: 1 }).state);
      const ahead = passedOverAhead(model, s);
      const was = s;
      while (s.step < count && s.phase !== "ended") s = answered(advance(model, answered(s), { maxSteps: 1 }).state);
      if (!ahead) continue;
      warned++;
      expect(ahead.year).toBe(2034);
      for (const code of ahead.councils) {
        // the engine took backing from it by P3 before the count, enough alone to take it under
        const took = p3(s, code, was.step, count);
        expect(took).toBeLessThan(0);
        expect(was.councils[code]!.backing + took).toBeLessThan(at);
      }
      const lost = lostAt(model, s, 2034)!;
      for (const c of lost.councils) {
        const rec = s.election.records.find((r) => r.year === 2034)!;
        const frame = s.history.find((f) => f.year === 2034)!;
        // tipped by P3 alone: the card says passed over
        if (frame.councils[c.code]!.backing - p3(s, c.code, s.election.records.at(-2)?.step ?? 0, rec.step) >= at) { expect(c.cause).toBe("passed"); named++; }
      }
    }
    expect(warned).toBeGreaterThan(0);
    expect(named).toBeGreaterThan(0);
  });
});
