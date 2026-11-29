/**
 * Protection calls an event off (Luke's decision, 28 Nov 2026, docs/design/luke-notes.md item 3):
 * a warned event never lands in a council where its protection is working when it is due. Unit
 * cases on the fixture (one council, two councils with one protected, a river, a grown event), then
 * whole games on every board, judged from the projects' own ready steps, not from the engine's rule.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { holds, siteCouncils } from "./conditions";
import { tick } from "./clock";
import { forecast, landEvents } from "./events";
import { boardFixture, FIXTURE_COUNCILS } from "./fixture";
import { ctxOf, handState, standing } from "./hand-state";
import { seedPeople } from "./people";
import { playPrepper } from "./test-prepper";
import type { BoardModel, BoardState, CouncilCode, ForecastedEvent } from "./types";
import { BOARD_IDS } from "../boardIds";

const { merthyr, rct, cardiff } = FIXTURE_COUNCILS;
const fixture = boardFixture();

function state(step = 2): BoardState {
  const s = handState(fixture, { future: "wet-decades", start: "warm-homes" });
  seedPeople(ctxOf(fixture, s));
  s.step = step;
  return s;
}

function warn(s: BoardState, f: Omit<ForecastedEvent, "fromStep" | "toStep" | "step">): void {
  s.forecast.push({ ...f, fromStep: s.step, toStep: s.step, step: s.step });
}

describe("an event is called off where it is protected when it is due", () => {
  it("an outside event: one of its prepared_by projects working there calls it off, and nothing lands", () => {
    const s = state();
    s.projects.push(standing("back-local-firms", { council: rct }));
    warn(s, { event: "downturn", councils: [rct], severity: 3 });
    const work = s.councils[rct]!.measures.work;
    landEvents(ctxOf(fixture, s));
    expect(s.councils[rct]!.measures.work).toBe(work);
    expect(s.events).toEqual([]);
    expect(s.calledOff).toEqual([{ event: "downturn", step: 2, council: rct, by: ["back-local-firms@" + rct] }]);
    expect(s.pending.filter((p) => p.kind === "respond")).toEqual([]);
    expect(forecast(fixture, s).calledOff).toEqual([{ event: "downturn", name: fixture.events.find((e) => e.id === "downturn")!.name, step: 2, stopped: [{ council: rct, by: ["back-local-firms"] }], landed: [] }]);
  });

  it("the step that calls it off raises a called-off stop naming the council and what stopped it", () => {
    const s = state();
    s.projects.push(standing("back-local-firms", { council: rct }));
    warn(s, { event: "downturn", councils: [rct], severity: 3 });
    const { report } = tick(fixture, s);
    const stop = report.stops.find((x) => x.kind === "called_off");
    expect(stop).toMatchObject({ kind: "called_off", council: rct, ref: "downturn", hard: false, say: { key: "board.stop.called_off" } });
    expect(stop!.say.vars?.project).toEqual(fixture.projects.find((p) => p.id === "back-local-firms")!.name);
  });

  it("a project still being built protects nothing: the event lands in full", () => {
    const hit = (status?: "building") => {
      const s = state();
      if (status) s.projects.push(standing("back-local-firms", { council: rct }, 0, status));
      warn(s, { event: "downturn", councils: [rct], severity: 3 });
      const work = s.councils[rct]!.measures.work;
      landEvents(ctxOf(fixture, s));
      return { drop: work - s.councils[rct]!.measures.work, off: s.calledOff ?? [] };
    };
    expect(hit("building").drop).toBeCloseTo(hit().drop, 6);
    expect(hit("building").off).toEqual([]);
  });

  it("two councils warned, one protected: called off there, lands in full in the other", () => {
    const plain = state();
    warn(plain, { event: "downturn", councils: [rct], severity: 3 });
    const before = plain.councils[rct]!.measures.work;
    landEvents(ctxOf(fixture, plain));
    const fullDrop = before - plain.councils[rct]!.measures.work;

    const s = state();
    s.projects.push(standing("skills-college", { council: cardiff }));
    warn(s, { event: "downturn", councils: [rct, cardiff], severity: 3 });
    const rctWork = s.councils[rct]!.measures.work;
    const cardiffWork = s.councils[cardiff]!.measures.work;
    expect(forecast(fixture, s).warnings[0]!.stoppedIn).toEqual([{ council: cardiff, by: ["skills-college"] }]);
    landEvents(ctxOf(fixture, s));
    expect(s.councils[cardiff]!.measures.work).toBe(cardiffWork);
    expect(rctWork - s.councils[rct]!.measures.work).toBeCloseTo(fullDrop, 6);
    expect(s.events).toEqual([{ event: "downturn", step: 2, councils: [rct], severity: 3, prepared: true }]);
    expect(s.calledOff).toEqual([{ event: "downturn", step: 2, council: cardiff, by: ["skills-college@" + cardiff] }]);
    expect(s.pending).toContainEqual({ kind: "respond", event: "downturn", councils: [rct] });
    expect(forecast(fixture, s).calledOff[0]).toMatchObject({ stopped: [{ council: cardiff, by: ["skills-college"] }], landed: [rct] });
  });

  it("a storm is called off downstream too where the water is slowed upstream", () => {
    const s = state(3);
    s.projects.push(standing("slow-the-water", { council: merthyr }));
    warn(s, { event: "storm-taff", councils: [merthyr, rct], severity: 3 });
    landEvents(ctxOf(fixture, s));
    expect(s.events).toEqual([]);
    expect((s.calledOff ?? []).map((r) => r.council)).toEqual([merthyr, rct]);
  });

  it("a grown event: its trigger is checked again, so a project it says must be missing calls it off, and so does easing", () => {
    const tip = (setUp: (s: BoardState) => void) => {
      const s = state(8); // a wet block on the wet decades
      s.councils[rct]!.risks.tip = 3;
      setUp(s);
      warn(s, { event: "tip-moves", councils: [rct], severity: 0 });
      landEvents(ctxOf(fixture, s));
      return s;
    };
    const landed = tip(() => {});
    expect(landed.events.map((e) => e.event)).toEqual(["tip-moves"]);
    const safe = tip((s) => s.projects.push(standing("coal-tips-safe", { council: rct })));
    expect(safe.events).toEqual([]);
    expect(safe.calledOff).toEqual([{ event: "tip-moves", step: 8, council: rct, by: ["coal-tips-safe@" + rct] }]);
    expect(safe.pending).toEqual([]);
    const eased = tip((s) => { s.councils[rct]!.risks.tip = 2; });
    expect(eased.calledOff).toEqual([{ event: "tip-moves", step: 8, council: rct, by: [] }]);
  });

  it("good news is never called off", () => {
    const s = state(8);
    s.projects.push(standing("welsh-school", { council: cardiff }));
    warn(s, { event: "school-full", councils: [cardiff], severity: 0 });
    landEvents(ctxOf(fixture, s));
    expect(s.events.map((e) => e.event)).toEqual(["school-full"]);
    expect(s.calledOff ?? []).toEqual([]);
  });
});

/** The board as it stood at step `at`: every project whose ready step had come is working. */
function boardAt(s: BoardState, at: number): BoardState {
  return { ...s, projects: s.projects.filter((p) => p.readyStep <= at).map((p) => ({ ...p, status: "working" as const })) };
}

/** Councils with a river running into `code` (an event that travels down a river is prepared for upstream too). */
function upstreamOf(model: BoardModel, code: CouncilCode): CouncilCode[] {
  return model.links.filter((l) => l.kind === "river" && l.to === code).map((l) => l.from);
}

/**
 * Every landing in a finished game, checked against what was working at its step: no `prepared_by`
 * project in reach, and for a grown event every "must be missing" project test of its trigger still
 * true. Returns how many councils were called off, and how many of those by a named project.
 */
function checkGame(model: BoardModel, s: BoardState, label: string): { off: number; byProject: number } {
  for (const r of s.events) {
    const e = model.events.find((d) => d.id === r.event)!;
    if (e.good) continue;
    const then = boardAt(s, r.step);
    for (const c of r.councils) {
      const reach = new Set([c, ...(e.travels === "downstream" ? upstreamOf(model, c) : [])]);
      const guard = then.projects.find((p) => e.prepared_by.includes(p.project) && siteCouncils(model, p).some((x) => reach.has(x)));
      expect(guard?.id, `${label}: ${e.id} landed in ${c} at step ${r.step} with ${guard?.id} working`).toBeUndefined();
      if (e.origin !== "grown") continue;
      for (const t of e.trigger.filter((x) => x.kind === "project" && x.not)) {
        expect(holds(model, then, c, t), `${label}: ${e.id} landed in ${c} at step ${r.step} though ${JSON.stringify(t)} failed`).toBe(true);
      }
    }
  }
  const off = s.calledOff ?? [];
  for (const r of off) {
    for (const id of r.by) expect(boardAt(s, r.step).projects.some((p) => p.id === id), `${label}: ${r.event} called off by ${id}, not working at ${r.step}`).toBe(true);
    expect(s.events.some((x) => x.event === r.event && x.step === r.step && x.councils.includes(r.council)), `${label}: ${r.event} both called off and landed in ${r.council}`).toBe(false);
  }
  return { off: off.length, byProject: off.filter((r) => r.by.length > 0).length };
}

describe.each(BOARD_IDS)("whole games on %s", (board) => {
  let model: BoardModel;
  beforeAll(() => {
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  });

  it("no event lands in a council where its protection was working when it was due", () => {
    let off = 0;
    let byProject = 0;
    // the default warnings, and the longest the rule book allows (so more builds come in time)
    for (const rules of [undefined, { "E1.warn_years": 3, "E1.grown_warn_years": 3 }]) {
      for (const g of [1, 2, 3]) {
        const s = playPrepper(model, g, rules);
        const n = checkGame(model, s, `${board} game ${g}${rules ? " long warnings" : ""}`);
        off += n.off;
        byProject += n.byProject;
      }
    }
    // not empty: protection did call events off in these games
    expect(byProject).toBeGreaterThan(0);
    expect(off).toBeGreaterThanOrEqual(byProject);
  }, 300_000);
});
