// What Play closes (cold playtest 11, must fix 2): every open reading that holds the clock, never
// a card or a place visit, and nothing when time may run anyway. Over every combination of what
// can be open, closing what Play names leaves nothing that holds the clock but a card or a visit.
import { describe, expect, it } from "vitest";
import { holdOf, type Screenful, type SheetKind } from "./hold";
import { readingsToClose, closesCouncil } from "./play";

const calm: Screenful = {
  phase: "play", answerWaiting: false, queued: 0, hidden: false, holdWhileReading: true,
  sheet: null, selected: false, why: false, visit: false, warning: false, term: false,
};

describe("Play closes what holds the clock", () => {
  it("the build menu, a sheet, Why?, a warning or a past term", () => {
    expect(readingsToClose({ ...calm, sheet: "build", selected: true })).toEqual(["build"]);
    for (const sheet of ["tree", "laws", "settings"] as SheetKind[]) expect(readingsToClose({ ...calm, sheet })).toEqual([sheet]);
    expect(readingsToClose({ ...calm, why: true, sheet: "build", selected: true })).toEqual(["build", "why"]);
    expect(readingsToClose({ ...calm, warning: true })).toEqual(["warning"]);
    expect(readingsToClose({ ...calm, term: true })).toEqual(["term"]);
  });
  it("a council open: Play closes it and time runs (Luke, 29 Nov 2026: stop on council)", () => {
    expect(closesCouncil({ ...calm, selected: true })).toBe(true);
    expect(readingsToClose({ ...calm, selected: true })).toEqual([]);
    expect(closesCouncil({ ...calm, selected: true, sheet: "build" })).toBe(true);
    expect(closesCouncil({ ...calm, selected: true, queued: 1 })).toBe(false);
    expect(closesCouncil({ ...calm, selected: true, holdWhileReading: false })).toBe(false);
  });
  it("never a card, a visit, or a sheet that does not hold the clock", () => {
    expect(readingsToClose({ ...calm, queued: 1, sheet: "laws" })).toEqual([]);
    expect(readingsToClose({ ...calm, phase: "respond", answerWaiting: true, why: true })).toEqual([]);
    expect(readingsToClose({ ...calm, visit: true })).toEqual([]);
    expect(readingsToClose({ ...calm, sheet: "tree", holdWhileReading: false })).toEqual([]);
    expect(readingsToClose(calm)).toEqual([]);
  });
  it("over every combination, what is left after Play holds the clock only by a card, a visit or a hidden page", () => {
    const sheets: SheetKind[] = [null, "build", "tree", "laws", "settings"];
    const flags = [false, true];
    let n = 0;
    for (const sheet of sheets) for (const selected of flags) for (const why of flags) for (const visit of flags)
      for (const warning of flags) for (const term of flags) for (const queued of [0, 1]) for (const hidden of flags) {
        const s: Screenful = { ...calm, sheet, selected, why, visit, warning, term, queued, hidden };
        const shut = readingsToClose(s);
        const after: Screenful = {
          ...s,
          sheet: shut.some((r) => r === sheet) ? null : s.sheet,
          why: shut.includes("why") ? false : why,
          warning: shut.includes("warning") ? false : warning,
          term: shut.includes("term") ? false : term,
          selected: closesCouncil(s) ? false : selected,
        };
        const left = holdOf(after);
        expect(left === null || ["stop", "visit", "hidden"].includes(left), JSON.stringify({ s, shut, left })).toBe(true);
        n++;
      }
    expect(n).toBe(5 * 2 ** 7);
  });
});
