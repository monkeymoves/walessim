/**
 * Package 10 (content and words) checks the files it owns in model/board against package 7's
 * shape and cross-reference checks, then the content promises of docs/design/v2-board.md
 * sections 5.3, 7.1, 9 and 16.5.3, on every board: four branches to four keystones, 24 shared events
 * (8 outside, 16 grown, 5 good) and a board's own grown ones, fourteen endings with letters for both
 * weaker scores, the places on its councils, every Welsh
 * string flagged for review, the same slots in both languages, and every cited source real.
 * The phase 2 project rules are in projects.test.ts, the chapters in story.test.ts and the
 * engine's words in words.test.ts.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";
import { checkBoardFile, crossCheck } from "../model";
import type { BoardModel } from "../engine/types";
import { boardFile, boardIds, contentModel, parsed, placeFiles, root, slots, texts } from "./load";

describe("board content (package 10)", () => {
  it("every owned file passes the shape check", () => {
    for (const [file, value] of Object.entries(parsed)) expect(checkBoardFile(file, value), file).toEqual([]);
  });

  it.each(boardIds)("the content of board %s passes the cross-reference checks on the fixture", (board) => {
    expect(crossCheck(contentModel(board))).toEqual([]);
  });

  it.each(boardIds)("board %s has four branches, each with tier 1 and tier 2 projects and one keystone", (board) => {
    const m = contentModel(board);
    expect(m.branches.map((b) => b.id)).toEqual(["valleys", "made_here", "landscape", "homes"]);
    for (const b of m.branches) {
      const ps = m.projects.filter((p) => p.branch === b.id);
      expect(ps.filter((p) => p.tier === 1).length, b.id).toBeGreaterThanOrEqual(2);
      expect(ps.filter((p) => p.tier === 2 && !p.legacy_of).length, b.id).toBeGreaterThanOrEqual(1);
      expect(ps.filter((p) => p.keystone).length, b.id).toBe(1);
    }
    expect(m.projects.filter((p) => p.keystone).map((p) => p.id).sort()).toEqual(["cluster-roots", "heat-and-homes", "rivers-room", "work-up-the-line"]);
  });

  it("has 24 shared events: 8 from outside, 16 grown from the board, 5 of them good news", () => {
    const e = (parsed["events.yaml"] as { events: BoardModel["events"] }).events;
    expect(e.length).toBe(24);
    expect(e.filter((x) => x.origin === "outside").length).toBe(8);
    expect(e.filter((x) => x.origin === "grown").length).toBe(16);
    expect(e.filter((x) => x.good).length).toBe(5);
    for (const t of ["weather", "economy", "prices"] as const) expect(e.some((x) => x.track === t), t).toBe(true);
    for (const x of e) expect(x.responses.length, x.id).toBeGreaterThanOrEqual(2);
  });

  it.each(boardIds)("board %s adds only events that grow from the board, each with two answers", (board) => {
    const shared = new Set((parsed["events.yaml"] as { events: { id: string }[] }).events.map((x) => x.id));
    const own = contentModel(board).events.filter((x) => !shared.has(x.id));
    for (const x of own) {
      expect(x.origin, x.id).toBe("grown");
      expect(x.responses.length, x.id).toBeGreaterThanOrEqual(2);
    }
  });

  // Luke's decision (28 Nov 2026, luke-notes.md item 3): a preparing project working where the
  // event is due calls it off there (events-protect.ts), so no `size` rule names one: it would never apply.
  it.each(boardIds)("on board %s every outside event keeps two preparing projects, and no size rule names one", (board) => {
    for (const e of contentModel(board).events.filter((x) => x.origin === "outside")) {
      expect(e.prepared_by.length, e.id).toBeGreaterThanOrEqual(2);
      for (const p of e.prepared_by) {
        expect(e.size.some((s) => s.when.some((c) => c.kind === "project" && c.project === p)), `${e.id} ${p}`).toBe(false);
      }
    }
  });

  it.each(boardIds)("board %s has fourteen endings with three evidence lines, one fallback, and at least three letters each", (board) => {
    const m = contentModel(board);
    expect(m.endings.length).toBe(14);
    expect(m.endings.filter((e) => e.when.length === 0).map((e) => e.id)).toEqual(["patchwork"]);
    expect(new Set(m.endings.map((e) => e.priority)).size).toBe(14);
    for (const id of ["comeback", "long-game", "holding-line", "gamble"]) expect(m.endings.some((e) => e.id === id), id).toBe(true);
    // Luke's note 5: the extremes, named by the result band before every other ending
    const first = [...m.endings].sort((a, b) => a.priority - b.priority).slice(0, 2);
    expect(first.map((e) => e.when)).toEqual([[{ kind: "result", band: "much_worse" }], [{ kind: "result", band: "much_better" }]]);
    expect(m.letters.length).toBeGreaterThanOrEqual(42);
    for (const e of m.endings) {
      expect(e.evidence.length, e.id).toBe(3);
      for (const lower of ["life", "left", "either"] as const) expect(m.letters.some((l) => l.ending === e.id && l.lower === lower), `${e.id} ${lower}`).toBe(true);
    }
    for (const l of m.letters) expect(l.signoff.en, l.id).toMatch(/\(a made-up voice\)$/);
  });

  it("keeps The drift for a game with fewer than six projects, and The gamble for the big employer", () => {
    const m = contentModel();
    expect(m.endings.find((e) => e.id === "drift")?.when).toEqual([{ kind: "projects", at_most: 5 }]);
    expect(m.endings.find((e) => e.id === "gamble")?.when).toContainEqual({ kind: "event_landed", event: "employer-leaves" });
    const fallback = m.endings.find((e) => e.when.length === 0)!;
    expect(Math.max(...m.endings.map((e) => e.priority))).toBe(fallback.priority);
  });

  it.each(boardIds)("board %s has three or more starts with tier 1 free projects, and every place on its councils", (board) => {
    const m = contentModel(board);
    expect(m.starts.length).toBeGreaterThanOrEqual(3);
    for (const s of m.starts) expect(m.projects.find((x) => x.id === s.free_project)?.tier, s.id).toBe(1);
    const councils = boardFile(board).councils;
    const here = placeFiles.map((f) => parsed[f] as unknown as BoardModel["places"][number]).filter((p) => councils.includes(p.council));
    expect(m.places.map((p) => p.id).sort()).toEqual(here.map((p) => p.id).sort());
    // Each place is offered by something on the board: its `offered_by` is the one home for that (Luke's note 4).
    const ids = new Set([...m.projects, ...m.events].map((x) => x.id));
    for (const p of m.places) for (const id of [...(p.offered_by.projects ?? []), ...(p.offered_by.events ?? [])]) expect(ids.has(id), `${p.id} ${id}`).toBe(true);
    for (const p of m.places) expect((p.offered_by.projects?.length ?? 0) + (p.offered_by.events?.length ?? 0), p.id).toBeGreaterThan(0);
  });

  // A new place file joins the board by itself (docs/HOW-TO-EDIT.md), so this checks the four are kept, not that there are only four.
  it("keeps the South East's four places (Luke's notes, item 4: the Usk valley is the fourth)", () => {
    expect(contentModel("southeast").places.map((p) => p.id)).toEqual(expect.arrayContaining(["ebbw-vale", "gwent-levels", "rhondda", "usk-valley"]));
  });

  it("every text has English and Welsh, Welsh flagged for review, and the same slots in both", () => {
    for (const [file, value] of Object.entries(parsed)) {
      for (const { path, t } of texts(value)) {
        const at = `${file} ${path}`;
        expect(t.en.trim().length, at).toBeGreaterThan(0);
        expect(t.cy.trim().length, at).toBeGreaterThan(0);
        expect(t.cy_review, at).toBe(true);
        expect(slots(t.cy), at).toEqual(slots(t.en));
      }
    }
  });

  it("names no turn: time is in years and seasons now", () => {
    for (const [file, value] of Object.entries(parsed)) {
      for (const { path, t } of texts(value)) expect(t.en, `${file} ${path}`).not.toMatch(/\b(this|next|a|each|per) turn\b/i);
    }
  });

  it("every source the content cites is in model/sources.yaml or model/sources-extra.yaml", () => {
    const ids = new Set<string>();
    const main = yaml.load(readFileSync(join(root, "model", "sources.yaml"), "utf8")) as { sources: { id: string }[] };
    const extra = yaml.load(readFileSync(join(root, "model", "sources-extra.yaml"), "utf8")) as { sources: { id: string }[] };
    for (const s of [...main.sources, ...extra.sources]) ids.add(s.id);
    for (const board of boardIds) {
      const m = contentModel(board);
      const cited = [...m.projects, ...m.events, ...m.places].flatMap((x) => x.sources.map((s) => `${x.id}: ${s}`));
      expect(cited.length).toBeGreaterThan(0);
      expect(cited.filter((c) => !ids.has(c.split(": ")[1]!)), board).toEqual([]);
    }
  });
});
