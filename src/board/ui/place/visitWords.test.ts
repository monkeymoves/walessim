// The visit result card's words (Luke's notes, item 4): for every place on every board, each of its
// choices made on a fresh game and on one ten years on, the card says the grade, a reason and what
// changed, with the very numbers the engine applied, in English and Welsh, and every grade rule of
// every place has a reason of its own. Before the choice, each light place option says how it can go,
// rule by rule, and agrees with the grade the engine then gives. Whole games are
// engine/places-visits.test.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { hasKey, setLang, t } from "../../../i18n";
import { acceptBoardModel } from "../../model/load";
import { act, advance, newBoard, visitResult, type BoardModel, type BoardState, type Condition, type PlaceDef, type VisitResult } from "../../engine/api";
import { changedLines, changeWords, factorWords, oddsLines, reasonClause, whyLines } from "./visitWords";
import { BOARD_IDS } from "../../boardIds";

const BOARDS = BOARD_IDS;
const load = (board: string): BoardModel =>
  acceptBoardModel(JSON.parse(readFileSync(join(__dirname, "..", "..", "..", "..", "public", `board-model.${board}.json`), "utf8")));

afterEach(() => setLang("en"));

describe.each(BOARDS)("the visit result card on %s", (board) => {
  let model: BoardModel;
  const results: VisitResult[] = [];
  /** The picks behind each result, in the same order. */
  const picked: string[][] = [];
  beforeAll(() => {
    model = load(board);
    const fresh = newBoard(model, 7, model.starts[0]!.id);
    const later = advance(model, fresh, { maxSteps: 40, stopOn: [] }).state;
    for (const base of [fresh, later]) {
      for (const place of model.places) {
        for (const picks of choices(place)) {
          const offered: BoardState = { ...base, phase: "play", pending: [{ kind: "visit", place: place.id, council: place.council, offeredBy: { event: "test" }, since: base.step }] };
          const action = { kind: "visit" as const, place: place.id, picks };
          results.push(visitResult(model, offered, act(model, offered, action), action)!);
          picked.push(picks);
        }
      }
    }
  }, 120_000);

  it("has a result for every choice of every place", () => {
    expect(results.length).toBe(2 * model.places.reduce((n, p) => n + choices(p).length, 0));
    expect(results.every(Boolean)).toBe(true);
  });

  it("says what changed with the engine's numbers: the factor, the backing moved and now, each other change", () => {
    for (const r of results) {
      const lines = changedLines(model, r).join("\n");
      if (r.project && r.project.factor !== 1) expect(lines).toContain(factorWords(r.project.factor));
      if (r.backing.delta !== 0) expect(lines).toContain(changeWords(r.backing.delta));
      for (const c of r.changes) expect(lines).toContain(changeWords(c.delta));
      expect(lines).not.toMatch(/[{}]|boardend\.|boardui\./);
    }
  });

  it("gives one plain reason in each language, never a key or a blank slot", () => {
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      for (const r of results) {
        const why = whyLines(model, r.grade, r.because);
        expect(why.length).toBeGreaterThan(0);
        for (const line of [...why, ...changedLines(model, r)]) expect(line).not.toMatch(/[{}]|boardend\.|boardui\.|undefined/);
      }
    }
  });

  it("has a reason of its own for every grade rule of every place, in both languages", () => {
    const conds: Condition[] = model.places.flatMap((p) => (p.options ?? []).flatMap((o) => o.grades.flatMap((g) => g.when)));
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      const other = reasonClause(model, { kind: "year", from: 2030 });
      for (const c of conds) {
        expect(reasonClause(model, c), JSON.stringify(c)).not.toBe(other);
        if (c.kind === "project" && c.tag) expect(hasKey(`boardend.visit.tag.${c.tag}`), c.tag).toBe(true);
      }
    }
  });

  it("says before the choice how each option can go, and the grade it then gets is one it named", () => {
    const light = model.places.filter((p) => p.options?.length);
    for (const lang of ["en", "cy"] as const) {
      setLang(lang);
      for (const p of light) for (const o of p.options!) {
        const lines = oddsLines(model, o);
        // one line a rule, then the otherwise (or one line when it has no rule)
        expect(lines.length, `${p.id} ${o.id}`).toBe(o.grades.length ? o.grades.length + 1 : 1);
        for (const line of lines) expect(line).not.toMatch(/[{}]|boardend\.|boardui\.|undefined/);
      }
    }
    setLang("en");
    for (const [i, r] of results.entries()) {
      const p = model.places.find((x) => x.id === r.place);
      const o = p?.options?.find((x) => x.id === picked[i]![0]);
      if (!o) continue;
      expect(oddsLines(model, o).join(" "), `${p!.id} ${o.id}`).toContain(`goes ${t(`boardend.grade.${r.grade}`)}`);
    }
  });
});

/** Each way a place can be chosen: each T3 option, or the first three tips or threads of a T1 or T2 board. */
function choices(place: PlaceDef): string[][] {
  if (place.options) return place.options.map((o) => [o.id]);
  const ids = (place.board?.tips ?? place.board?.options ?? []).map((x: { id: string }) => x.id);
  return [ids.slice(0, 3)];
}
