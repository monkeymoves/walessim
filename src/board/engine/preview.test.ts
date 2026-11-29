/**
 * The build preview's notes agree with the board (playtest 11): "{measure} is already good in
 * {council}" never names what that council is asking for (must-fix 12), and a fresh start names
 * the council it is for, never "here" where something stands (should-fix 7). Checked on every project
 * and site of All Wales, at states from whole bot games, and the term reports of those games never
 * list one council and measure twice for one cause (explain.ts `reportLines`).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { askingFor } from "./asked";
import { allBots, playGame, startFor } from "./bots";
import { preview } from "./preview";
import { freshStartHere } from "./roots";
import type { Action, BoardModel, BoardState, ReportLine, Text } from "./types";

const model: BoardModel = assembleBoardModel({ ...readBoardInputs(), board: "wales" }).model;
const nameOf = (code: string): Text => model.councils.find((c) => c.code === code)!.name;
const codeOf = (name: Text): string => model.councils.find((c) => c.name.en === name.en)!.code;

/** Every build a player could weigh: each council project in each council, each line project on each line. */
function builds(): Action[] {
  const out: Action[] = [];
  for (const def of model.projects) {
    if (def.site === "link") for (const l of model.links) out.push({ kind: "build", project: def.id, site: { link: l.id } });
    else for (const c of model.game.councils) out.push({ kind: "build", project: def.id, site: { council: c } });
  }
  return out;
}

const states: BoardState[] = [];
const lines: ReportLine[][] = [];

beforeAll(() => {
  const bots = allBots(model).filter((b) => ["skilled", "scatter", "random"].includes(b.id));
  bots.forEach((bot, i) => {
    let seen = 0;
    playGame(model, bot, 6100 + i * 11, startFor(model, i), undefined,
      (s) => { if (seen++ % 24 === 0) states.push(structuredClone(s)); },
      (reports) => { for (const r of reports) if (r.term) lines.push(r.term.lines); });
  });
}, 300_000);

describe("the build preview's notes agree with the board (All Wales)", () => {
  it("never says a measure is already good where the council is asking for it, and names a fresh start's own council", () => {
    const all = builds();
    let less = 0, fresh = 0;
    for (const s of states) {
      for (const a of all) {
        if (a.kind !== "build") continue;
        for (const n of preview(model, s, a).notes) {
          if (n.key === "board.build.preview_need_less") {
            less++;
            const code = codeOf(n.vars!.council as Text);
            const measure = model.measures.find((m) => m.name.en === (n.vars!.measure as Text).en)!.id;
            expect(askingFor(model, s, code), `${a.project} in ${code}`).not.toContain(measure);
          }
          if (n.key === "board.build.preview_fresh_start") {
            fresh++;
            const code = codeOf(n.vars!.council as Text);
            expect(freshStartHere(model, s, code), `${a.project}: fresh start in ${code}`).toBe(true);
            expect(n.vars!.council).toEqual(nameOf(code));
          }
        }
      }
    }
    expect(states.length).toBeGreaterThan(5);
    expect(less, "need less notes seen").toBeGreaterThan(0);
    expect(fresh, "fresh start notes seen").toBeGreaterThan(0);
  });

  it("never lists one council and measure twice for one cause in a term report", () => {
    expect(lines.length).toBeGreaterThan(5);
    for (const term of lines) {
      const keys = term.map((l) => `${l.council}|${l.quantity}|${JSON.stringify(l.why.cause)}`);
      expect(new Set(keys).size, keys.join(" / ")).toBe(keys.length);
    }
  });
});
