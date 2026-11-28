/**
 * Link projects on commuting links (v3-wales.md section 3: a fast bus on the trunk road, so mid
 * Wales has a lever): one site for each pair of councils, a pair with a railway built on its line,
 * and a commuting link carries a quality only once a link project stood on it.
 */
import { describe, expect, it } from "vitest";
import { act, advance, newBoard } from "./clock";
import { boardFixture, FIXTURE_COUNCILS } from "./fixture";
import { bestQualityAt, linkSites, qualityBetween } from "./link-sites";
import { options } from "./projects";
import { playGame } from "./test-play";
import type { BoardModel, LinkKind } from "./types";

const { merthyr, rct, cardiff } = FIXTURE_COUNCILS;

/** The fixture with its link project ("frequent-trains") able to sit on these kinds of link. */
function withKinds(kinds: LinkKind[]): BoardModel {
  const m = structuredClone(boardFixture());
  m.projects.find((p) => p.id === "frequent-trains")!.link_kinds = kinds;
  return m;
}

describe("where a link project stands", () => {
  it("on rail links only, by default, as before", () => {
    expect(linkSites(boardFixture()).map((l) => l.id)).toEqual(["rail:merthyr-rct", "rail:rct-cardiff"]);
  });

  it("on commuting links: one site a pair, the busier direction, never a stub", () => {
    expect(linkSites(boardFixture(), ["commute"]).map((l) => l.id)).toEqual(["commute:rct-cardiff", "commute:merthyr-rct", "commute:merthyr-cardiff"]);
    expect(linkSites(boardFixture(), ["rail", "commute"]).map((l) => l.id)).toEqual(["rail:merthyr-rct", "rail:rct-cardiff", "commute:merthyr-cardiff"]);
  });

  it("offers a commuting site in the build menu, and a bus there lifts that link once it works", () => {
    const m = withKinds(["commute"]);
    const site = { link: "commute:merthyr-cardiff" };
    let s = newBoard(m, 3, "warm-homes");
    expect(options(m, s, cardiff).some((o) => o.project === "frequent-trains" && o.action.kind === "build" && o.action.site.link === site.link)).toBe(true);
    expect(options(m, s).some((o) => o.project === "frequent-trains" && o.action.kind === "build" && o.action.site.link?.startsWith("rail:"))).toBe(false);
    s = { ...s, coins: 20 };
    s = act(m, s, { kind: "build", project: "frequent-trains", site });
    expect(qualityBetween(m, s, merthyr, cardiff)).toBe(1);
    for (let i = 0; i < 40 && s.projects[0]!.status !== "working"; i++) s = advance(m, s, { maxSteps: 1 }).state;
    expect(s.projects[0]!.status).toBe("working");
    expect(s.linkQuality[site.link]).toBe(2);
    expect(qualityBetween(m, s, merthyr, cardiff)).toBe(2);
    expect(bestQualityAt(m, s, cardiff)).toBeGreaterThanOrEqual(2);
  });

  it("over whole games with nothing on a commuting link, only rail links carry a quality", () => {
    const model = boardFixture();
    for (const n of [1, 2, 3, 4]) {
      const { state } = playGame(model, n, model.starts[n % model.starts.length]!.id);
      expect(Object.keys(state.linkQuality).every((id) => model.links.find((l) => l.id === id)?.kind === "rail"), `game ${n}`).toBe(true);
      expect(bestQualityAt(model, state, rct)).toBeGreaterThanOrEqual(1);
    }
  });

  it("over whole games with a bus allowed, every link project stands on a site the rules allow", () => {
    const m = withKinds(["rail", "commute"]);
    const sites = new Set(linkSites(m, ["rail", "commute"]).map((l) => l.id));
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const { state } = playGame(m, n, m.starts[n % m.starts.length]!.id, 3);
      for (const p of state.projects) if (p.site.link) expect(sites.has(p.site.link), `${p.id}`).toBe(true);
    }
  });
});
