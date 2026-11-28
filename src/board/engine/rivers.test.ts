/**
 * Local truth for the river links of model/board/rivers.yaml, checked against OS Open Rivers and
 * the council boundaries in docs/research/v3-rivers.md (playtest 8, should-fix 12: "The Ely
 * flooded Barry", though the Ely reaches the sea at Cardiff). Each river runs one way, one hop at
 * a time, and ends where the real river does. Water runs downhill (S4) and storms name the river,
 * so a fork, a loop or a wrong mouth puts a flood in the wrong town.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";

interface River { id: string; kind: string; from: string; to: string; name: { en: string }; outside?: boolean; to_check?: boolean }
const links = (yaml.load(readFileSync(resolve(__dirname, "../../../model/board/rivers.yaml"), "utf8")) as { links: River[] }).links;
const sharedStubs = (JSON.parse(readFileSync(resolve(__dirname, "../../../model/data/board-commute-wales.json"), "utf8")) as { stubs: { id: string }[] }).stubs.map((s) => s.id);

/** Council codes by name, for readable expectations. */
const C = {
  gwynedd: "W06000002", conwy: "W06000003", denbighshire: "W06000004", flintshire: "W06000005", wrexham: "W06000006",
  ceredigion: "W06000008", powys: "W06000023", pembrokeshire: "W06000009", carmarthenshire: "W06000010", swansea: "W06000011",
  npt: "W06000012", bridgend: "W06000013", vale: "W06000014", cardiff: "W06000015", rct: "W06000016", caerphilly: "W06000018",
  blaenauGwent: "W06000019", torfaen: "W06000020", monmouthshire: "W06000021", newport: "W06000022", merthyr: "W06000024",
} as const;

/** Each river's course, source to sea, through councils and the stubs in England it passes. */
const COURSES: Record<string, string[]> = {
  Dee: [C.gwynedd, C.denbighshire, C.wrexham, "stub:cheshire-west", C.flintshire],
  Elwy: [C.conwy, C.denbighshire],
  Alyn: [C.denbighshire, C.flintshire, C.wrexham],
  Severn: [C.powys, "stub:shropshire"],
  Wye: [C.powys, "stub:herefordshire", C.monmouthshire],
  Dyfi: [C.gwynedd, C.powys, C.ceredigion],
  Teifi: [C.ceredigion, C.carmarthenshire],
  Taf: [C.pembrokeshire, C.carmarthenshire],
  Loughor: [C.carmarthenshire, C.swansea],
  Tawe: [C.powys, C.npt, C.swansea],
  Neath: [C.powys, C.npt],
  Taff: [C.powys, C.merthyr, C.rct, C.cardiff],
  Rhymney: [C.caerphilly, C.cardiff],
  Ebbw: [C.blaenauGwent, C.caerphilly, C.newport],
  "Afon Lwyd": [C.torfaen, C.newport],
  Usk: [C.powys, C.monmouthshire, C.newport],
  Ely: [C.rct, C.vale, C.cardiff],
  Ogmore: [C.bridgend, C.vale],
};

/** Hops the research calls weak: the river is mostly a shared boundary there. */
const WEAK = ["river:dyfi:powys-ceredigion", "river:teifi:ceredigion-carmarthenshire", "river:loughor:carmarthenshire-swansea", "river:ogmore:bridgend-vale-of-glamorgan"];

describe("river links follow the real rivers", () => {
  it("every river in rivers.yaml is one known course, link by link, and nothing else", () => {
    expect(links.every((l) => l.kind === "river")).toBe(true);
    const byRiver = new Map<string, River[]>();
    for (const l of links) byRiver.set(l.name.en, [...(byRiver.get(l.name.en) ?? []), l]);
    expect([...byRiver.keys()].sort()).toEqual(Object.keys(COURSES).sort());
    for (const [river, course] of Object.entries(COURSES)) {
      const hops = course.slice(1).map((to, i) => `${course[i]}>${to}`).sort();
      expect((byRiver.get(river) ?? []).map((l) => `${l.from}>${l.to}`).sort(), river).toEqual(hops);
    }
  });

  it("no river forks or loops: each council sends a river on once and is on its course once", () => {
    const seen = new Set<string>();
    for (const l of links) {
      const k = `${l.name.en}|${l.from}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
    for (const [river, course] of Object.entries(COURSES)) expect(new Set(course).size, river).toBe(course.length);
  });

  it("ends each river where the real one reaches the sea or leaves Wales", () => {
    const mouth = (name: string) => {
      const rows = links.filter((l) => l.name.en === name);
      return rows.filter((l) => !rows.some((m) => m.from === l.to)).map((l) => l.to);
    };
    expect(mouth("Ely")).toEqual([C.cardiff]); // not the Vale's coast at Barry
    expect(mouth("Dee")).toEqual([C.flintshire]); // through Chester, into Flintshire at Saltney
    expect(mouth("Wye")).toEqual([C.monmouthshire]);
    expect(mouth("Severn")).toEqual(["stub:shropshire"]);
  });

  it("joins only councils and shared stubs, and marks a row with a stub at one end as outside", () => {
    const nodes = new Set<string>([...Object.values(C), ...sharedStubs]);
    for (const l of links) {
      expect(nodes.has(l.from) && nodes.has(l.to), l.id).toBe(true);
      expect(Boolean(l.outside), l.id).toBe(l.from.startsWith("stub:") || l.to.startsWith("stub:"));
    }
  });

  it("marks to check exactly the weak cases of the research", () => {
    expect(links.filter((l) => l.to_check).map((l) => l.id).sort()).toEqual([...WEAK].sort());
  });
});
