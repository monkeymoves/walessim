/**
 * The build card's warning lines say what the engine will do (luke-notes.md item 3). Over whole
 * games on every board, before each year's builds, every build a live warning bears on is worded,
 * then built on a copy of the board and played on past the warned window:
 * - "in time" lines: the event is called off in every council the line names, by this build;
 * - "too late" lines: this build stops nothing of this warning;
 * - "elsewhere" lines: this build stops nothing of this warning either.
 * The line always names the season the build is finished by and the window's, from the real numbers.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { setLang } from "../../i18n";
import { act, advance, forecast, options, playPrepper, warningCover } from "../engine/api";
import type { Action, BoardModel, BoardState, WarningCover } from "../engine/api";
import { coverSay, coverWords } from "./protectWords";
import { councilName, whenWords } from "./words";
import { BOARD_IDS } from "../boardIds";

/** Play a copy of the board on past the warned window, answering what must be answered. */
function pastWindow(model: BoardModel, s: BoardState, toStep: number): BoardState {
  let x = s;
  for (let guard = 0; guard < 40 && x.step <= toStep && x.phase !== "ended"; guard++) {
    if (x.phase === "respond") {
      const o = options(model, x).find((y) => y.allowed && y.action.kind === "respond");
      if (!o) break;
      x = act(model, x, o.action);
      continue;
    }
    x = advance(model, x, { maxSteps: toStep + 1 - x.step }).state;
  }
  return x;
}

/** Councils this warning was called off in by the build with this state id, up to the window's end. */
function stoppedBy(s: BoardState, c: WarningCover, id: string): string[] {
  return (s.calledOff ?? []).filter((r) => r.event === c.event && r.step >= c.fromStep && r.step <= c.toStep && r.by.includes(id)).map((r) => r.council);
}

describe.each(BOARD_IDS)("build card warning lines on %s", (board) => {
  let model: BoardModel;
  beforeAll(() => {
    setLang("en");
    model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  });

  it("match the engine: in time stops it where the line says, too late and elsewhere stop nothing", () => {
    const seen = new Map<string, number>();
    let checks = 0;
    const look = (s: BoardState) => {
      if (checks >= 60) return;
      for (const w of forecast(model, s).warnings.filter((x) => !x.good)) {
        for (const council of w.councils) {
          for (const o of options(model, s, council).filter((x) => x.allowed && x.action.kind === "build")) {
            const action = o.action as Extract<Action, { kind: "build" }>;
            for (const c of warningCover(model, s, action).filter((x) => x.event === w.event)) {
              const say = coverSay(c);
              const words = coverWords(model, c);
              if (say !== "already" && say !== "elsewhere") {
                expect(words).toContain(whenWords(model, c.readyStep));
                expect(words).toContain(whenWords(model, c.fromStep));
                expect(c.readyStep).toBe(o.readyStep);
              }
              // where it covers, except for a once-only event it is too late for (there is no next one)
              const once = !!model.events.find((e) => e.id === c.event)?.once;
              if (!(say === "late" && once)) for (const k of say === "elsewhere" ? c.left : c.covers) expect(words).toContain(councilName(model, k));
              if ((seen.get(say) ?? 0) >= 6 || checks >= 60) continue;
              seen.set(say, (seen.get(say) ?? 0) + 1);
              checks++;
              const id = `${action.project}@${action.site.council ?? action.site.link}`; // its state id
              const after = pastWindow(model, act(model, s, action), c.toStep);
              if (say === "in_time" || say === "in_time_only") {
                expect(words).toMatch(/^In time/);
                expect(stoppedBy(after, c, id).sort(), `${board} ${c.event} ${id}`).toEqual([...c.covers].sort());
              } else if (say === "late") {
                expect(words).toMatch(/^Too late/);
                expect(stoppedBy(after, c, id), `${board} ${c.event} ${id}`).toEqual([]);
              } else if (say === "elsewhere") {
                expect(stoppedBy(after, c, id), `${board} ${c.event} ${id}`).toEqual([]);
              }
            }
          }
        }
      }
    };
    for (const rules of [undefined, { "E1.warn_years": 3, "E1.grown_warn_years": 3 }]) {
      for (const g of [1, 2]) playPrepper(model, g, rules, 1, look);
    }
    // the lines that matter most were each held to the engine at least once
    expect(seen.get("in_time") ?? 0).toBeGreaterThan(0);
    expect(seen.get("late") ?? 0).toBeGreaterThan(0);
  }, 300_000);
});
