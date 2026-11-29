/**
 * The ending, evidence, letter and record checks of endings-truth.test.ts: what the end screen
 * says about the Wales you built agrees with the board (playtest 8, must-fix 4 and 5; playtest 9,
 * must-fix 3 and should-fix 2; playtest 10, must-fix 1, 6 and 8, should-fix 10).
 * Test support only: called inside that file's describe, on the games it plays once.
 */
import { expect, it } from "vitest";
import { siteCouncil, siteCouncils } from "../engine/conditions";
import { firstRise, focusOf, letterChoices, pickEnding } from "../engine/endings";
import { gapClosed, gapTold } from "../engine/endings-evidence";
import { notBuildable } from "../engine/endings-not-built";
import { councilByName, en, fill, openYear, projectNamed, saidOf, type Truth } from "./games";
import { countBacking } from "../engine/people";
import { fairnessGap } from "../engine/score";
import { townOf } from "../engine/story-places";
import { stepOfYear, yearOfStep } from "../engine/time";
import { endKeystone } from "../engine/types";
import type { BoardState, SayVar, Text } from "../engine/types";
import { backingAtEnd, dealsOf } from "../ui/end/record";
import { letterChoicesOf } from "../ui/end/view";

/**
 * The big employer left in at least one game. On a small board a college is within a link of
 * almost every site, so it may never leave and no game can end in The gamble (South West, five
 * councils); the checks below are then about nothing, not failing.
 */
const employerLeft = (games: { state: { events: { event: string }[] } }[]): boolean =>
  games.some((g) => g.state.events.some((e) => e.event === "employer-leaves"));

export function letterChecks(truth: () => Truth): void {
  it("the Wales you did not build is not one you built, nor one whose keystone stands", () => {
    const { model, games } = truth();
    for (const g of games) {
      const other = model.endings.find((e) => e.id === g.end.notBuilt.id)!;
      expect(other.id, g.label).not.toBe(g.end.id);
      expect(notBuildable(model, g.state, other), `${g.label}: offered ${other.id}`).toBe(false);
      for (const c of other.when) {
        if (c.kind !== "keystone") continue;
        expect(g.state.projects.some((p) => p.project === c.project && p.status === "working"), `${g.label}: ${other.id} keystone stands`).toBe(false);
      }
    }
  });

  it("no gap line says the opposite of a gap chapter", () => {
    const { model, games } = truth();
    const closed = /\bgap\b[^.]*\b(closed|smallest|narrower|smaller|catch up)\b/i;
    const wider = /\bgap\b[^.]*\b(wide|wider|grown|widened)\b/i;
    for (const g of games) {
      const told = gapTold(model, g.state);
      const lines = g.end.evidence.map((l) => fill(l.say.vars!.line as Text, l.say.vars!));
      if (told.has("closed")) for (const l of lines) expect(l, `${g.label}: a gap chapter said it closed`).not.toMatch(wider);
      if (told.has("wider")) for (const l of lines) expect(l, `${g.label}: a gap chapter said it grew`).not.toMatch(closed);
      // and the line reads the same measure the chapters read
      for (const l of lines) {
        if (closed.test(l)) expect(gapClosed(model, g.state), `${g.label}: ${l}`).toBe(true);
        if (wider.test(l)) expect(gapClosed(model, g.state), `${g.label}: ${l}`).toBe(false);
      }
    }
  });

  it("every year given for a keystone is the year it opened", () => {
    const { model, games } = truth();
    for (const g of games) {
      const keystones = g.state.projects.filter((p) => p.status === "working" && model.projects.find((d) => d.id === p.project)?.keystone);
      for (const k of keystones) {
        const def = model.projects.find((d) => d.id === k.project)!;
        const year = openYear(model, k);
        for (const m of g.state.story.moments.filter((x) => x.kind === "keystone" && x.ref === k.project)) {
          expect(m.year, `${g.label}: ${def.name.en} moment`).toBe(year);
        }
        for (const c of g.end.story.chapters.filter((x) => x.chapter === "keystone-opened" && en(x.slots.project) === def.name.en)) {
          expect(year >= c.fromYear && year <= c.toYear, `${g.label}: ${def.name.en} opened ${year}, chapter ${c.fromYear} to ${c.toYear}`).toBe(true);
        }
        const slots = g.end.letter.slots as Record<string, SayVar>;
        if (en(slots.project) === def.name.en) expect(slots.year, `${g.label}: letter`).toBe(year);
        for (const l of g.end.evidence) if (en(l.say.vars!.project) === def.name.en) expect(l.say.vars!.year, `${g.label}: evidence`).toBe(year);
      }
    }
  });

  it("an ending about an event names one council: its evidence, its letter and the chapter of that term", () => {
    const { model, games } = truth();
    let seen = 0;
    for (const g of games) {
      const def = model.endings.find((e) => e.id === g.end.id)!;
      const focus = focusOf(model, g.state, def);
      if (!focus) continue;
      seen++;
      expect(g.end.letter.from, g.label).toBe(focus);
      for (const l of g.end.evidence) if (l.council) expect(l.council, `${g.label}: ${fill(l.say.vars!.line as Text, l.say.vars!)}`).toBe(focus);
    }
    // a chapter about unprepared economic trouble, in a term the big employer left unprepared, names the council it left
    for (const g of games) {
      for (const e of g.state.events.filter((x) => x.event === "employer-leaves" && !x.prepared)) {
        const year = yearOfStep(model, e.step);
        for (const c of g.end.story.chapters.filter((x) => x.chapter === "work-went" && e.step >= stepOfYear(model, x.fromYear) && e.step < stepOfYear(model, x.toYear))) {
          expect(en(c.slots.council), `${g.label}: employer left ${year}`).toBe(model.councils.find((x) => x.code === e.councils[0])!.name.en);
        }
      }
    }
    // not empty: wherever the big employer ever left in these games, at least one ended in The gamble
    if (employerLeft(games)) expect(seen, "games that ended in The gamble").toBeGreaterThanOrEqual(1);
  });

  it("where a letter's council turned a corner, the project it names had opened by then", () => {
    const { model, games } = truth();
    for (const g of games) {
      const slots = g.end.letter.slots as Record<string, SayVar>;
      if (slots.project === undefined) continue;
      const def = model.endings.find((e) => e.id === g.end.id)!;
      const own = projectNamed(model, en(slots.project));
      const about = def.when.some((c) => c.kind === "keystone" && endKeystone(model, c) === own?.id) || (own?.id === "big-employer" && def.id === "gamble");
      const rose = firstRise(g.state, g.end.letter.from);
      if (about || rose === null) continue;
      const opened = g.state.projects.filter((p) => p.status !== "building" && siteCouncils(model, p).includes(g.end.letter.from) && p.readyStep + 1 <= rose);
      if (opened.length === 0) continue;
      const named = g.state.projects.find((p) => p.project === own?.id && siteCouncils(model, p).includes(g.end.letter.from) && openYear(model, p) === slots.year);
      expect(named && named.readyStep + 1 <= rose, `${g.label}: ${en(slots.project)} ${String(slots.year)}, turned ${yearOfStep(model, rose)}`).toBe(true);
    }
  });

  it("a town the board never shows is named with its council, and a chapter's town is in its council", () => {
    const { model, games } = truth();
    for (const g of games) {
      for (const { where, text } of saidOf(model, g)) {
        for (const c of model.councils.filter((x) => model.game.councils.includes(x.code))) {
          // a council whose name holds its town (Neath Port Talbot) is not the town named bare
          const seen = text.split(c.name.en).join("§");
          for (const town of c.towns.filter((x) => x.en !== c.name.en)) {
            const bare = new RegExp(`\\b${town.en}\\b(?!, in §)`);
            expect(seen, `${g.label} ${where}`).not.toMatch(bare);
          }
        }
      }
      for (const c of g.end.story.chapters) {
        if (c.slots.town === undefined || c.slots.council === undefined) continue;
        const code = councilByName(model, en(c.slots.council))!;
        expect(en(c.slots.town), `${g.label}: ${c.chapter}`).toBe(townOf(model, code).en);
      }
    }
  });

  it("the summary and the evidence agree about the gap, and with the board", () => {
    const { model, games } = truth();
    const closed = /\bgap\b[^.]*\b(closed|smallest|narrower|catch up)\b/i;
    const wider = /\bgap\b[^.]*\b(wide|wider|grown|widened)\b/i;
    for (const g of games) {
      const said = [g.end.summary.en, ...g.end.evidence.map((l) => fill(l.say.vars!.line as Text, l.say.vars!))];
      const saysClosed = said.some((x) => closed.test(x)), saysWider = said.some((x) => wider.test(x));
      expect(saysClosed && saysWider, `${g.label}: ${said.join(" | ")}`).toBe(false);
      const then = g.state.history[0]!.councils;
      const change = fairnessGap(model, g.state.councils) - fairnessGap(model, then);
      if (saysClosed) expect(change, `${g.label}: says the gap closed`).toBeLessThanOrEqual(0);
      if (saysWider) expect(change, `${g.label}: says the gap grew`).toBeGreaterThan(0);
    }
  });

  it("an evidence line or letter that names a project names one working there, opened that year", () => {
    const { model, games } = truth();
    const check = (label: string, s: BoardState, vars: Record<string, SayVar>, at: string | undefined) => {
      if (vars.project === undefined) return;
      const p = s.projects.find((x) => x.status === "working" && model.projects.find((d) => d.id === x.project)?.name.en === en(vars.project)
        && (!at || siteCouncils(model, x).includes(at)) && openYear(model, x) === vars.year);
      expect(p, `${label}: ${en(vars.project)} in ${at}, ${String(vars.year)}`).toBeDefined();
      expect(en(vars.project), label).not.toBe(en(vars.town));
    };
    for (const g of games) {
      for (const l of g.end.evidence) check(g.label, g.state, l.say.vars!, l.council ?? undefined);
      check(`${g.label} letter`, g.state, g.end.letter.slots as Record<string, SayVar>, g.end.letter.from);
      for (const l of g.end.evidence) expect(fill(l.say.vars!.line as Text, l.say.vars!), g.label).not.toMatch(/\{\w+\}/);
    }
  });

  it("a keystone ending's letter comes from the keystone's own council", () => {
    const { model, games } = truth();
    for (const g of games) {
      const def = model.endings.find((e) => e.id === g.end.id)!;
      const key = def.when.find((c) => c.kind === "keystone");
      if (key?.kind !== "keystone") continue;
      const p = g.state.projects.find((x) => x.project === endKeystone(model, key) && x.status === "working")!;
      expect(g.end.letter.from, g.label).toBe(siteCouncil(model, p));
    }
  });

  it("different game numbers open on different letters for the same ending", () => {
    const { model, games } = truth();
    const g = games[0]!;
    const built = pickEnding(model, g.state);
    const firsts = new Set<string>();
    for (let seed = 0; seed < 6; seed++) firsts.add(letterChoices(model, { ...g.state, seed }, built, g.end.scores.lower)[0]!.id);
    expect(firsts.size).toBeGreaterThanOrEqual(2);
    for (const e of model.endings) {
      for (const lower of ["life", "left"] as const) {
        expect(letterChoices(model, g.state, e, lower).length, `${e.id} ${lower}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("The gamble's summary, evidence and letter agree on whether work came back", () => {
    const { model, games } = truth();
    const back = /found new work|work in .* again/i;
    const fell = /picking up the pieces|Work and pay fell|Work and pay in .* is lower/i;
    let gambles = 0;
    for (const g of games) {
      const said = [g.end.summary.en, ...saidOf(model, g).map((x) => x.text)];
      const saysBack = said.filter((x) => back.test(x)), saysFell = said.filter((x) => fell.test(x));
      expect(saysBack.length > 0 && saysFell.length > 0, `${g.label}: ${[...saysBack, ...saysFell].join(" | ")}`).toBe(false);
      if (g.end.id !== "gamble") continue;
      gambles++;
      const from = g.end.letter.from;
      const change = g.state.councils[from]!.measures.work - g.state.history[0]!.councils[from]!.measures.work;
      if (saysBack.length) expect(change, `${g.label}: says work came back in ${from}`).toBeGreaterThanOrEqual(0);
      if (saysFell.length) expect(change, `${g.label}: says work fell in ${from}`).toBeLessThan(0);
    }
    if (employerLeft(games)) expect(gambles, "games that ended in The gamble").toBeGreaterThanOrEqual(1);
  });

  it("the end screen offers the letters the engine offers, each one sayable whole", () => {
    const { model, games } = truth();
    for (const g of games) {
      const built = model.endings.find((e) => e.id === g.end.id)!;
      const engine = letterChoices(model, g.state, built, g.end.scores.lower, g.end.letter.slots as Record<string, unknown>).map((l) => l.id);
      const screen = letterChoicesOf(model, g.end);
      expect([...screen].sort(), g.label).toEqual([...engine].sort());
      expect(screen[0], g.label).toBe(g.end.letter.letter);
      expect(screen.length, `${g.label}: ${g.end.id}`).toBeGreaterThanOrEqual(1);
      for (const part of saidOf(model, g).filter((x) => x.where.startsWith("letter"))) {
        const def = model.letters.find((l) => `letter ${l.id}` === part.where)!;
        if (part.text === fill(def.named, g.end.letter.slots as Record<string, SayVar>)) continue;
        expect(part.text, `${g.label} ${part.where}`).not.toMatch(/\{\w+\}/);
      }
    }
  });

  it("every ending offers at least two letters whichever way work went", () => {
    const { model, games } = truth();
    const g = games[0]!;
    const name = model.councils[0]!.name;
    for (const e of model.endings) {
      for (const lower of ["life", "left"] as const) {
        for (const work of [{ work_back_in: name }, { work_fell_in: name }]) {
          const slots = { council: name, town: name, place: name, ...work };
          expect(letterChoices(model, g.state, e, lower, slots).length, `${e.id} ${lower} ${Object.keys(work)[0]}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("the record gives every deal its year, no line twice, and ends on the backing the top strip shows", () => {
    const { model, games } = truth();
    let deals = 0;
    for (const g of games) {
      const lines = dealsOf(model, g.state);
      deals += lines.length;
      const keys = lines.map((d) => `${d.council}:${d.measure}:${d.kept}:${d.year}`);
      expect(new Set(keys).size, `${g.label}: ${keys.join(" / ")}`).toBe(keys.length);
      for (const d of lines) {
        expect(d.year, `${g.label}: ${d.council}`).toBeGreaterThanOrEqual(d.made);
        expect(d.year, g.label).toBeLessThanOrEqual(model.game.end_year);
      }
      const years = lines.map((d) => d.year);
      expect(years, g.label).toEqual([...years].sort((a, b) => a - b));
      const end = backingAtEnd(model, g.state)!;
      expect(end.backers, g.label).toBe(countBacking(model, g.state).backers.length);
      expect(end.year).toBe(model.game.end_year);
    }
    expect(deals, "deals judged across the games").toBeGreaterThanOrEqual(3);
  });
}
