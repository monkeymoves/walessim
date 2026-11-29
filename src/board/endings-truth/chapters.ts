/**
 * The chapter checks of endings-truth.test.ts: what the story's chapters and moments say agrees
 * with the board (playtest 8, must-fix 4 and 5; playtest 10, must-fix 7 and should-fix 10).
 * Test support only: called inside that file's describe, on the games it plays once.
 */
import { expect, it } from "vitest";
import { siteCouncil } from "../engine/conditions";
import { inArea } from "../engine/areas";
import { boardAt, chapterDef, councilByName, en, fill, toldEvents, youngMean, type Truth } from "./games";
import { eventRiver, isRiverEvent, shownYear } from "../engine/story-terms";
import { eventRiverAt } from "../engine/story-places";
import { stepOfYear, yearOfStep } from "../engine/time";
import type { Text } from "../engine/types";

export function chapterChecks(truth: () => Truth): void {
  it("no chapter name twice, no empty slot", () => {
    const { model, games } = truth();
    for (const g of games) {
      const names = g.end.story.chapters.map((c) => fill(chapterDef(model, c).name, c.slots));
      expect(new Set(names).size, `${g.label}: ${names.join(" / ")}`).toBe(names.length);
      for (const c of g.end.story.chapters) {
        const line = `${fill(chapterDef(model, c).name, c.slots)} ${fill(chapterDef(model, c).line, c.slots)}`;
        expect(line, g.label).not.toMatch(/\{\w+\}/);
      }
    }
  });

  it("the second floor is the term the first tier 2 opened", () => {
    const { model, games } = truth();
    for (const g of games) {
      const first = g.state.story.moments.filter((m) => m.kind === "tier_open" && m.ref?.endsWith(":2") && !m.ref.startsWith("legacy:")).sort((a, b) => a.step - b.step)[0];
      for (const c of g.end.story.chapters.filter((x) => x.chapter === "second-floor")) {
        expect(first, g.label).toBeDefined();
        const year = yearOfStep(model, first!.step);
        expect(year >= c.fromYear && year <= c.toYear, `${g.label}: tier 2 opened ${year}, chapter ${c.fromYear} to ${c.toYear}`).toBe(true);
      }
    }
  });

  it("young people come home only in a term the valleys gained them, and leave only when they lost them", () => {
    const { model, games } = truth();
    const valleys = inArea(model, "edge");
    for (const g of games) {
      for (const c of g.end.story.chapters) {
        if (c.chapter !== "coming-home" && c.chapter !== "leaving-years") continue;
        const change = youngMean(boardAt(model, g.state, c.toYear), valleys) - youngMean(boardAt(model, g.state, c.fromYear), valleys);
        const said = `${g.label}: ${c.chapter} ${c.fromYear} to ${c.toYear}, valley young adults moved ${change.toFixed(2)}`;
        if (c.chapter === "coming-home") expect(change, said).toBeGreaterThan(0);
        else expect(change, said).toBeLessThan(0);
      }
    }
  });

  it("no turning point says valley young adults left in a term told as Coming home, or came in a term told as The leaving years", () => {
    const { model, games } = truth();
    const valleys = inArea(model, "edge");
    for (const g of games) {
      for (const c of g.end.story.chapters) {
        const against = c.chapter === "coming-home" ? "down" : c.chapter === "leaving-years" ? "up" : null;
        if (!against) continue;
        const clash = g.end.story.turningPoints.filter((m) => m.kind === "people" && m.ref === against && valleys.includes(m.council ?? "")
          && m.step >= stepOfYear(model, c.fromYear) && m.step < stepOfYear(model, c.toYear));
        expect(clash.map((m) => `${m.council} ${m.year}`), `${g.label}: ${c.chapter} ${c.fromYear} to ${c.toYear}`).toEqual([]);
      }
    }
  });

  it("a keystone chapter names a keystone that opened that term, in the council it names", () => {
    const { model, games } = truth();
    for (const g of games) {
      for (const c of g.end.story.chapters.filter((x) => x.chapter === "keystone-opened")) {
        const name = en(c.slots.project), where = councilByName(model, en(c.slots.council));
        const k = g.state.projects.find((p) => model.projects.find((d) => d.id === p.project)?.name.en === name && p.status === "working"
          && p.readyStep >= stepOfYear(model, c.fromYear) && p.readyStep < stepOfYear(model, c.toYear));
        expect(k, `${g.label}: ${name} in ${en(c.slots.council)}, ${c.fromYear} to ${c.toYear}`).toBeDefined();
        expect(siteCouncil(model, k!), g.label).toBe(where);
      }
    }
  });

  it("a river chapter names a river of the council it names, where a flood landed (or was called off) that term", () => {
    const { model, games } = truth();
    for (const g of games) {
      for (const c of g.end.story.chapters.filter((x) => x.slots.river !== undefined && /\{river\}/.test(chapterDef(model, x).line.en))) {
        const where = councilByName(model, en(c.slots.council))!;
        const rivers = model.links.filter((l) => l.kind === "river" && (l.from === where || l.to === where)).map((l) => l.name?.en);
        expect(rivers, `${g.label}: ${en(c.slots.river)} in ${en(c.slots.council)}`).toContain(en(c.slots.river));
        const flood = toldEvents(g.state).some((e) => isRiverEvent(model, e.event) && e.councils.includes(where)
          && e.step >= stepOfYear(model, c.fromYear) && e.step < stepOfYear(model, c.toYear));
        expect(flood, `${g.label}: no river flood in ${en(c.slots.council)} ${c.fromYear} to ${c.toYear}`).toBe(true);
      }
    }
  });

  it("one flood is on one river in every telling: chapters, evidence and the turns not taken", () => {
    const { model, games } = truth();
    let told = 0;
    for (const g of games) {
      const floods = toldEvents(g.state).filter((e) => isRiverEvent(model, e.event) && !model.events.find((d) => d.id === e.event)?.good);
      // a chapter's river is the river of a flood that landed (or was held) in its council that term
      for (const c of g.end.story.chapters.filter((x) => x.slots.river !== undefined && /\{river\}/.test(`${chapterDef(model, x).name.en} ${chapterDef(model, x).line.en}`))) {
        const where = councilByName(model, en(c.slots.council));
        const term = floods.filter((e) => e.step >= stepOfYear(model, c.fromYear) && e.step < stepOfYear(model, c.toYear));
        const rivers = term.filter((e) => !where || e.councils[0] === where).map((e) => eventRiver(model, e)?.en);
        expect(rivers, `${g.label}: ${fill(chapterDef(model, c).name, c.slots)} (${c.fromYear} to ${c.toYear})`).toContain(en(c.slots.river));
        told++;
      }
      // an evidence line that names a flood's year names that flood's river
      for (const l of g.end.evidence) {
        const v = l.say.vars!;
        if (v.river === undefined || !l.council || !(v.line as Text).en.includes("{river}")) continue;
        // evidence tells floods that landed only
        const there = floods.filter((e) => g.state.events.includes(e) && e.councils.includes(l.council!));
        const last = there[there.length - 1];
        if (last) expect(en(v.river), `${g.label}: ${fill(v.line as Text, v)}`).toBe(eventRiverAt(model, last, l.council)!.en);
      }
    }
    expect(told, "river chapters told").toBeGreaterThanOrEqual(1);
  });

  it("every year said for a flood is the year the board's season words give it", () => {
    const { model, games } = truth();
    for (const g of games) {
      for (const l of g.end.evidence) {
        const v = l.say.vars!;
        if (v.river === undefined || v.year === undefined || !l.council || !(v.line as Text).en.includes("{river}")) continue;
        const there = g.state.events.filter((e) => e.councils.includes(l.council!) && isRiverEvent(model, e.event) && !model.events.find((d) => d.id === e.event)?.good);
        const last = there[there.length - 1];
        expect(v.year, `${g.label}: ${fill(v.line as Text, v)}`).toBe(last ? shownYear(model, last.step) : model.game.first_year);
      }
      for (const m of g.state.story.moments) {
        if (m.kind === "keystone" || m.kind === "election") continue;
        expect(m.year, `${g.label}: ${m.kind} at step ${m.step}`).toBe(shownYear(model, m.step));
      }
    }
  });
}
