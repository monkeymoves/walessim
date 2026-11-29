// The result at the top of the end screen, and the letter a device shows: pure working, checked
// on hand-made games (the fixture) so each rule is seen once.
import { describe, expect, it } from "vitest";
import * as api from "../../engine/api";
import type { BoardState, Ending } from "../../engine/api";
import { pickLetter } from "./found";
import { backingAtEnd, calledOffOf, dealsOf, electionsOf, hardGame, lowestIn, promiseOf, shareShown, sharesShown, shownGap, shownYearOf, turnsNotTaken, verdictOf } from "./record";
import { letterChoicesOf, letterOf } from "./view";
import { verdictLine } from "./Verdict";
import { t } from "../lang";
import { setLang } from "../../../i18n";
import { whenWords } from "../words";

const model = api.boardFixture();
const { merthyr, rct, cardiff } = api.FIXTURE_COUNCILS;
const scores = (start: number, left: number, auto: number): Pick<Ending, "scores" | "autopilot"> => ({
  scores: { life: left, left, lower: "left", result: left, start, band: left - start >= 3 ? "little_better" : left - start <= -3 ? "little_worse" : "same" },
  autopilot: { life: auto, left: auto, lower: "left", result: auto, start, band: "same" },
});
const fresh = (): BoardState => api.newBoard(model, 7, model.starts[0]!.id);
/** Rule G1's lines for these made-up games: a little at 3, much at 10. */
const LINES = { little: 3, much: 10 };

describe("the verdict", () => {
  it("says both comparisons: against 2026 and against doing nothing", () => {
    expect(verdictOf(scores(45, 51, 46) as Ending, LINES)).toMatchObject({ vsStart: "ahead", vsNothing: "ahead", start: 45, left: 51, autopilot: 46 });
    expect(verdictOf(scores(45, 41, 46) as Ending, LINES)).toMatchObject({ vsStart: "behind", vsNothing: "behind" });
    expect(verdictOf(scores(45, 45.3, 45.2) as Ending, LINES)).toMatchObject({ vsStart: "level", vsNothing: "level" });
  });

  it("never says worse than 2026 when the verdict line says about the same (the band decides)", () => {
    expect(verdictOf(scores(45, 43.5, 43) as Ending, LINES).vsStart).toBe("level");
  });

  it("a game is hard when it ends worse, behind doing nothing, or loses an election", () => {
    const s = fresh();
    expect(hardGame(s, verdictOf(scores(45, 50, 46) as Ending, LINES))).toBe(false);
    expect(hardGame(s, verdictOf(scores(45, 50, 54) as Ending, LINES))).toBe(true);
    s.election.records.push({ year: 2030, step: 16, result: "lost", backers: [merthyr], peopleShare: 0.2 });
    expect(hardGame(s, verdictOf(scores(45, 50, 46) as Ending, LINES))).toBe(true);
  });
});

describe("a hard future, and play that beat doing nothing (cold playtest 11, must fix 8)", () => {
  it("says the gap to doing nothing first, then a hard future, then 2026 (fun round)", () => {
    setLang("en");
    const end = scores(47.8, 44.5, 34.4) as Ending;
    const line = verdictLine(model, end, verdictOf(end, LINES), 10.1);
    expect(line.indexOf("10.1 points better than doing nothing")).toBe("About ".length);
    expect(line.indexOf("A hard")).toBeGreaterThan(line.indexOf("doing nothing"));
    expect(line.endsWith(t("boardend.band.little_worse"))).toBe(true);
    // level with doing nothing still leads, and no hard line in a kind future
    const level = scores(45, 45, 45) as Ending;
    expect(verdictLine(model, level, verdictOf(level, LINES), 0)).toBe(`${t("boardend.verdict.nothing.level")} ${t("boardend.band.same")}`);
  });

  it("calls the future hard only when doing nothing ended much worse than 2026", () => {
    expect(verdictOf(scores(47.8, 50, 37.8) as Ending, LINES).hardFuture).toBe(true);
    expect(verdictOf(scores(47.8, 50, 37.9) as Ending, LINES).hardFuture).toBe(false);
  });
});

describe("the gap in words matches the figures shown", () => {
  it("is the difference of the figures on screen, to a tenth as the top strip shows them, and never 0 when better or worse", () => {
    // the join's game: 45.3 to 51.6 showed "45 → 52" beside "about 6 points better"
    expect(shownGap(45.3, 51.6, "ahead")).toBe(6.3);
    // playtest 9: 45.4 and 57.6 must not read "about 13" beside "+12"
    expect(shownGap(45.44, 57.56, "ahead")).toBe(12.2);
    const tenth = (n: number) => Math.round(n * 10);
    for (let a = 40; a < 50; a += 0.13) {
      for (let b = 40; b < 50; b += 0.17) {
        const against = b - a > 0.5 ? "ahead" : b - a < -0.5 ? "behind" : "level";
        const g = shownGap(a, b, against);
        const shown = Math.abs(tenth(b) - tenth(a)) / 10;
        if (against === "level") expect(g).toBe(shown);
        else expect(g).toBe(Math.max(0.1, shown));
      }
    }
  });
});

describe("the record (playtest 10, must-fix 1 and 6, should-fix 6 and 10)", () => {
  it("every year the end gives for a step is the year the board's season words give it", () => {
    setLang("en");
    for (let step = 0; step <= model.game.steps; step++) {
      const year = Number(whenWords(model, step).match(/\d{4}/)![0]);
      expect(shownYearOf(model, step), `step ${step}: ${whenWords(model, step)}`).toBe(year);
    }
  });

  it("a share of people never reads against its result", () => {
    const { win, strong } = sharesShown(model);
    for (let share = 0; share <= 1.0001; share += 0.0007) {
      for (const result of ["lost", "win", "strong_win"] as const) {
        const n = shareShown(model, share, result);
        if (result === "lost") expect(n, `${share} lost`).toBeLessThanOrEqual(win);
        if (result === "win") { expect(n, `${share} won`).toBeGreaterThan(win); expect(n).toBeLessThan(strong); }
        if (result === "strong_win") expect(n, `${share} won well`).toBeGreaterThanOrEqual(strong);
      }
    }
    // and is the share, rounded, wherever that already agrees
    expect(shareShown(model, 0.71, "strong_win")).toBe(71);
    expect(shareShown(model, 0.58, "win")).toBe(58);
    expect(shareShown(model, 0.42, "lost")).toBe(42);
  });

  it("each election line carries its share of people, and the record ends on 2050", () => {
    const s = fresh();
    s.election.records.push({ year: 2030, step: 16, result: "win", backers: [merthyr], peopleShare: 0.5004 }, { year: 2034, step: 32, result: "strong_win", backers: [merthyr, rct], peopleShare: 0.71 });
    expect(electionsOf(model, s).map((e) => [e.year, e.share])).toEqual([[2030, 51], [2034, 71]]);
    const end = backingAtEnd(model, s)!;
    expect(end.year).toBe(model.game.end_year);
    expect(end.councils).toBe(model.game.councils.length);
  });

  it("each deal line gives the year it was judged, so one council's deals never read as one line repeated", () => {
    const s = fresh();
    const measure = model.measures[0]!.id;
    for (const made of [16, 32, 48]) s.deals.push({ council: rct, measure, madeStep: made, dueStep: made + 16, kept: false, brokenStep: made + 16 });
    s.deals.push({ council: cardiff, measure, madeStep: 64, dueStep: 80, kept: true });
    s.story.moments.push({ step: 70, year: 2043, kind: "deal", council: cardiff, ref: `${cardiff}@64:kept`, say: { key: "board.moment.deal.kept" }, weight: 0 });
    const lines = dealsOf(model, s);
    expect(lines.map((d) => [d.council, d.kept, d.year])).toEqual([[rct, false, 2034], [rct, false, 2038], [rct, false, 2042], [cardiff, true, 2043]]);
    expect(new Set(lines.map((d) => `${d.council}:${d.year}`)).size).toBe(lines.length);
    expect(lines[0]!.made).toBe(2030);
  });
});

describe("letters that need a slot the game cannot fill", () => {
  it("are not offered, and the end screen offers the same letters as the engine", () => {
    const own = model.letters.find((l) => l.ending === model.endings[0]!.id)!;
    const t = (en: string) => ({ en, cy: en, cy_review: true as const });
    const back = { ...own, id: "test-back", lower: "either" as const, body: t("Work came back to {work_back_in}.") };
    const fell = { ...own, id: "test-fell", lower: "either" as const, body: t("We are still picking up the pieces in {work_fell_in}.") };
    const m = { ...model, letters: [...model.letters, back, fell] };
    const end = (slots: Record<string, unknown>) => ({ id: own.ending, scores: { lower: "left" }, letter: { from: rct, letter: own.id, slots } }) as unknown as Ending;
    const name = model.councils.find((c) => c.code === rct)!.name;
    expect(letterChoicesOf(m, end({ town: name, work_back_in: name }))).toContain("test-back");
    expect(letterChoicesOf(m, end({ town: name, work_back_in: name }))).not.toContain("test-fell");
    expect(letterChoicesOf(m, end({ town: name, work_fell_in: name }))).toContain("test-fell");
    expect(letterChoicesOf(m, end({ town: name, work_fell_in: name }))).not.toContain("test-back");
    // a letter with no project still fits: only its named line is left out
    expect(letterOf(m, end({ town: name, work_fell_in: name }), "en", "test-fell")!.body).toContain("picking up the pieces in");
  });
});

describe("trouble called off on the record (Luke's note 3)", () => {
  it("lists every warning something built called off, once each, with where and by what, over whole games", () => {
    let seen = 0;
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const s = api.playPrepper(model, n);
      const lines = calledOffOf(model, s);
      const built = (s.calledOff ?? []).filter((r) => r.by.length > 0);
      expect(lines.reduce((a, l) => a + l.councils.length, 0), `game ${n}`).toBe(built.length);
      for (const l of lines) {
        expect(l.projects.length).toBeGreaterThan(0);
        for (const p of l.projects) expect(model.projects.some((d) => d.id === p), p).toBe(true);
        expect(l.year).toBeGreaterThanOrEqual(model.game.first_year);
      }
      seen += lines.length;
    }
    expect(seen).toBeGreaterThan(0);
  });
});
