import { describe, expect, it } from "vitest";
import { boardStubs, cutCommute, type CommuteCounts, type SharedStub } from "./commute-cut";

const tx = (en: string) => ({ en, cy: en, cy_review: true });
const shared: SharedStub[] = [{ id: "stub:bristol", name: tx("Bristol"), folds: ["E1", "E2"], centre: [191, 227.5] }];
const counts: CommuteCounts = {
  residents: { A: 1000, B: 2000 },
  // A: 50 to B, 6 and 5 to two places a stub folds, 9 to C off the board, 20 to D off the board.
  flows: { A: { B: 50, E1: 6, E2: 5, C: 9, D: 20 }, B: { A: 10, E1: 30 } },
  stubs: shared,
};
const councils = [{ code: "A", slug: "a" }, { code: "B", slug: "b" }];

describe("cutting a board's commute links from the counts", () => {
  it("adds the places a stub folds before the 1 in 100 test, and marks the link outside", () => {
    const { links } = cutCommute({ counts, councils, stubs: shared });
    expect(links.map((l) => [l.id, l.share, l.outside ?? false])).toEqual([
      ["commute:a-b", 0.05, false],
      ["commute:a-bristol", 0.011, true], // 6 and 5 in 1000: each under 1 in 100 alone
      ["commute:b-bristol", 0.015, true],
    ]);
    for (const l of links) expect(l).toMatchObject({ kind: "commute", honesty: "real", sources: ["nomis_census_odwp01ew"] });
  });

  it("folds a Welsh neighbour into a board's own stub, and lists what no stub stands for", () => {
    const own = { id: "stub:d", name: tx("D"), centre: [0, 0] as [number, number], folds: ["D"] };
    const { links, dropped } = cutCommute({ counts, councils, stubs: [own] });
    expect(links.map((l) => l.id)).toEqual(["commute:a-b", "commute:a-d"]); // B to A is 10 in 2000, under 1 in 100
    expect(dropped).toEqual([{ from: "B", to: "E1", share: 0.015 }]); // C, E1 and E2 from A are each under 1 in 100
  });

  it("orders each council's links by workers, most first, councils in display order", () => {
    const { links } = cutCommute({ counts, councils: [...councils].reverse(), stubs: shared });
    expect(links.map((l) => l.from)).toEqual(["B", "A", "A"]);
  });

  it("refuses a stub that folds a council on the board, or a place two stubs fold", () => {
    expect(() => cutCommute({ counts, councils, stubs: [{ ...shared[0]!, folds: ["B"] }] })).toThrow(/on the board/);
    expect(() => cutCommute({ counts, councils, stubs: [...shared, { ...shared[0]!, id: "stub:x", folds: ["E2"] }] })).toThrow(/two stubs/);
  });
});

describe("a board's stubs", () => {
  it("takes a shared stub by id alone, or the board's own with name, centre and folds", () => {
    const own = { id: "stub:npt", name: tx("Neath Port Talbot"), centre: [112.6, 202.2] as [number, number], folds: ["W06000012"] };
    expect(boardStubs([{ id: "stub:bristol" }, own], shared, "se").stubs.map((s) => s.id)).toEqual(["stub:bristol", "stub:npt"]);
  });

  it("refuses a half written stub or an unknown shared one", () => {
    expect(() => boardStubs([{ id: "stub:x", name: tx("X") }], shared, "se")).toThrow(/some of name, centre and folds/);
    expect(() => boardStubs([{ id: "stub:atlantis" }], shared, "se")).toThrow(/not in model\/data\/board-commute-wales.json/);
  });

  it("leaves out shared stubs, and says so, when the commuting file is missing", () => {
    expect(boardStubs([{ id: "stub:bristol" }], undefined, "se")).toEqual({ stubs: [], missing: ["stub:bristol"] });
  });
});
