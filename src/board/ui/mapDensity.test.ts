/**
 * The map's density rules at 1280 by 800 (v3-wales.md section 2), on the real outlines of the 22
 * councils: the Wales view is under 3 pixels a km; the councils under 28 pixels across are exactly
 * the ones a click zooms to their group, and each is a fair target once its group is in view; one
 * mark a council never overlaps another; and the links at Wales zoom are the rivers and each
 * council's strongest commute only.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeGeo } from "../../map/geo";
import { LaIndex } from "../../map/hit";
import type { BoardModel, LinkDef } from "../engine/api";
import { boardFixture } from "../engine/api";
import { clearSpots } from "../../map/clearSpots";
import type { Stitch } from "../../map";
import { acrossKm, boxesOverlap, MARK_PX, MIN_COUNCIL_PX, MIN_TARGET_PX, oneMarkEach, oneStitchEach, placeMarks, tooSmallToPick, walesLinks, type WalesMark } from "./mapDensity";

const root = join(__dirname, "..", "..", "..");
const geo = decodeGeo(JSON.parse(readFileSync(join(root, "public", "data", "wales-geo.json"), "utf8")));
const index = new LaIndex(geo.las);

/** The five groups of All Wales, as v3-wales.md section 7 names them. */
const GROUPS: Record<string, string[]> = {
  "north-west": ["W06000001", "W06000002", "W06000003"],
  "north-east": ["W06000004", "W06000005", "W06000006"],
  mid: ["W06000008", "W06000023"],
  "south-west": ["W06000009", "W06000010", "W06000011", "W06000012"],
  "south-east": ["W06000013", "W06000014", "W06000015", "W06000016", "W06000018", "W06000019", "W06000020", "W06000021", "W06000022", "W06000024"],
};

/**
 * The map's fit (src/map/national.ts `viewFor`) of a km box into the board's map stage at 1280 by
 * 800: the stage is the window less its margins, the top strip and the time line; Wales sits
 * between the group strip (left) and the council panel (right).
 */
const STAGE = { W: 1280 - 2 * 16, H: 800 - 60 - 150 };
const PAD = { left: 236, right: 356, top: 4, bottom: 4 };
type Box = [number, number, number, number];
function fit(box: Box): { s: number; ox: number; oy: number } {
  const left = PAD.left, right = STAGE.W - PAD.right, top = PAD.top, bottom = STAGE.H - PAD.bottom;
  const s = Math.min((bottom - top) / (box[3] - box[1]), (right - left) / (box[2] - box[0]));
  return { s, ox: (left + right) / 2 - ((box[0] + box[2]) / 2) * s, oy: (top + bottom) / 2 - ((box[1] + box[3]) / 2) * s };
}
const wholeBox = (codes: string[]): Box => {
  const b: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of codes) {
    const e = index.byCode.get(c)!.bbox;
    b[0] = Math.min(b[0], e[0]); b[1] = Math.min(b[1], e[1]); b[2] = Math.max(b[2], e[2]); b[3] = Math.max(b[3], e[3]);
  }
  return b;
};
/** A focus box with the map's margin round it (PaperMap.focusLas). */
const focusBox = (codes: string[]): Box => {
  const f = wholeBox(codes);
  const m = Math.max(10, 0.3 * Math.max(f[2] - f[0], f[3] - f[1]));
  return [f[0] - m, f[1] - m, f[2] + m, f[3] + m];
};
const walesView = fit(wholeBox(geo.las.map((l) => l.code)));
const across = new Map(geo.las.map((l) => [l.code, acrossKm(l.rings)]));

describe("map density at 1280 by 800", () => {
  it("measures a council across as the widest circle that fits inside it", () => {
    expect(acrossKm([[[0, 0], [10, 0], [10, 10], [0, 10]]])).toBeCloseTo(10, 0);
    // a long thin council is a thin target, whatever its area
    expect(acrossKm([[[0, 0], [40, 0], [40, 4], [0, 4]]])).toBeCloseTo(4, 0);
    expect(tooSmallToPick(10, MIN_COUNCIL_PX / 10 - 0.01)).toBe(true);
    expect(tooSmallToPick(10, MIN_COUNCIL_PX / 10 + 0.01)).toBe(false);
  });

  it("draws Wales under 3 pixels a km, so the smallest councils zoom to their group", () => {
    expect(walesView.s).toBeLessThan(3);
    const small = [...across].filter(([, km]) => tooSmallToPick(km, walesView.s)).map(([c]) => c).sort();
    // the design's three smallest are among them, and every one has a group to zoom to
    for (const c of ["W06000019", "W06000020", "W06000024"]) expect(small).toContain(c);
    for (const c of small) expect(Object.values(GROUPS).some((g) => g.includes(c))).toBe(true);
  });

  it("makes every council a target of 24 pixels or more at its group's zoom", () => {
    for (const [id, codes] of Object.entries(GROUPS)) {
      const v = fit(focusBox(codes));
      // a focus only ever zooms in (national.ts)
      const s = Math.max(v.s, walesView.s);
      for (const c of codes) expect(across.get(c)! * s, `${c} in ${id}`).toBeGreaterThanOrEqual(MIN_TARGET_PX);
    }
  });

  it("lays one mark a council at Wales zoom with no two overlapping, each by its council", () => {
    const at = (code: string): [number, number] => {
      const p = index.byCode.get(code)!.label;
      return [walesView.ox + p[0] * walesView.s, walesView.oy + p[1] * walesView.s];
    };
    const kinds: WalesMark["kind"][] = ["event", "finished", "up", "down"];
    // every council with a mark, and a second it must drop
    const marks: WalesMark[] = geo.las.flatMap((l, i) => {
      const [x, y] = at(l.code);
      return [
        { council: l.code, kind: kinds[i % 4]!, x, y: y + 12, title: "" },
        { council: l.code, kind: kinds[(i + 1) % 4]!, x, y: y + 12, title: "" },
      ];
    });
    const one = oneMarkEach(marks);
    expect(one).toHaveLength(geo.las.length);
    const placed = placeMarks(one);
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) expect(boxesOverlap(placed[i]!.box, placed[j]!.box), `${placed[i]!.council} and ${placed[j]!.council}`).toBe(false);
      const p = placed[i]!, home = at(p.council);
      expect(Math.hypot(p.x - home[0], p.y - (home[1] + 12))).toBeLessThanOrEqual(MARK_PX * 3);
    }
  });

  it("draws one stitch a council at Wales zoom, counting the rest", () => {
    const st = (id: string, la: string): Stitch => ({ id, at: { la }, kind: "built" });
    const one = oneStitchEach([st("a", "W1"), st("b", "W2"), st("c", "W1"), st("d", "W1")]);
    expect(one.map((x) => [x.id, x.count ?? 1])).toEqual([["a", 3], ["b", 1]]);
  });

  it("lays the stitches clear of each other at Wales zoom and at every group's zoom, however many projects", () => {
    const STITCH = 30;
    const check = (v: { s: number; ox: number; oy: number }, codes: string[], each: number, what: string) => {
      const asks = codes.flatMap((c) => {
        const p = index.byCode.get(c)!.label;
        return Array.from({ length: each }, () => ({ x: v.ox + p[0] * v.s, y: v.oy + p[1] * v.s, w: STITCH, h: STITCH }));
      });
      const spots = clearSpots(asks, [], { gap: 2, within: [0, 0, 1280, 800] });
      for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
        expect(boxesOverlap(spots[i]!.box, spots[j]!.box), `${what}: stitches ${i} and ${j}`).toBe(false);
      }
    };
    // Wales zoom: one stitch a council (oneStitchEach); a group: up to four projects a council
    check(walesView, geo.las.map((l) => l.code), 1, "Wales");
    for (const [id, codes] of Object.entries(GROUPS)) {
      const v = fit(focusBox(codes));
      check(v.s >= walesView.s ? v : walesView, codes, 4, id);
    }
  });

  it("keeps the most important mark of a council", () => {
    const m = (kind: WalesMark["kind"]): WalesMark => ({ council: "A", kind, x: 0, y: 0, title: kind });
    expect(oneMarkEach([m("up"), m("event"), m("finished")]).map((x) => x.kind)).toEqual(["event"]);
    expect(oneMarkEach([m("up"), m("down")]).map((x) => x.kind)).toEqual(["down"]);
  });
});

describe("links at Wales zoom", () => {
  const model: BoardModel = boardFixture();
  it("keep every river and each council's strongest commute, and no rail", () => {
    const kept = walesLinks(model);
    const inPlay = new Set(model.game.councils);
    expect(kept.some((l) => l.kind === "rail")).toBe(false);
    for (const l of model.links.filter((x) => x.kind === "river" && (inPlay.has(x.from) || inPlay.has(x.to)))) expect(kept).toContain(l);
    for (const code of model.game.councils) {
      const mine = model.links.filter((l): l is LinkDef & { share: number } => l.kind === "commute" && l.share !== undefined && (l.from === code || l.to === code));
      if (!mine.length) continue;
      const top = Math.max(...mine.map((l) => l.share));
      expect(kept.some((l) => mine.includes(l as never) && (l.share ?? 0) === top), code).toBe(true);
    }
    // no more commutes than councils
    expect(kept.filter((l) => l.kind === "commute").length).toBeLessThanOrEqual(model.game.councils.length);
  });
});
