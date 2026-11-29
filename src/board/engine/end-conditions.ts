/**
 * `EndCondition` tests on the whole board against the 2026 board (types-story.ts): used by the
 * endings (endings.yaml) and by the promise of each start (starts.yaml).
 */
import { metReady } from "./events-protect";
import { linkQuality } from "./link-sites";
import { councilMean, fairnessGap, lowestCouncils, lowestCount, scores, type MeasureBoard } from "./score";
import { yearOfStep } from "./time";
import { inArea } from "./areas";
import type { BoardModel, BoardState, CouncilCode, EndCondition, MeasureId } from "./types";
import { endKeystone } from "./types";


const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** The mean of the council furthest behind on a board, as the end screen's record row shows it. */
export function furthestBehind(model: BoardModel, board: MeasureBoard): number {
  const code = lowestCouncils(model, board, 1)[0];
  return code ? councilMean(board[code]!) : 0;
}

/** Working keystones on the board. */
export function keystonesStanding(model: BoardModel, state: BoardState): string[] {
  return state.projects
    .filter((p) => p.status === "working" && model.projects.find((d) => d.id === p.project)?.keystone)
    .map((p) => p.project);
}

/** Links whose quality is above their 2026 quality (a commuting link counts once a project raised it). */
function linksUpgraded(model: BoardModel, state: BoardState): number {
  return model.links.filter((l) => (linkQuality(state, l) ?? 1) > (l.quality ?? 1)).length;
}

const within = (n: number, c: { at_least?: number; at_most?: number }, defaultAtLeast: number): boolean => {
  const lo = c.at_least ?? (c.at_most === undefined ? defaultAtLeast : 0);
  return n >= lo && (c.at_most === undefined || n <= c.at_most);
};

/** Does one end condition hold for this state? */
export function endHolds(model: BoardModel, state: BoardState, c: EndCondition): boolean {
  const then = state.history[0]?.councils;
  const now = state.councils;
  const measureMean = (board: Record<CouncilCode, { measures: Record<MeasureId, number> }> | undefined, m: MeasureId, codes: CouncilCode[]) =>
    mean(codes.filter((x) => board?.[x]).map((x) => board![x]!.measures[m]));
  switch (c.kind) {
    case "keystones": return within(keystonesStanding(model, state).length, c, 1);
    case "keystone": {
      const key = endKeystone(model, c);
      return key !== undefined && keystonesStanding(model, state).includes(key);
    }
    case "gap": {
      if (!then) return false;
      const before = fairnessGap(model, then);
      const after = fairnessGap(model, now);
      return c.vs_2026 === "closed" ? after < before : after > before;
    }
    case "lowest_three": {
      if (!then) return false;
      const codes = lowestCouncils(model, then, lowestCount(model));
      const before = mean(codes.map((x) => councilMean(then[x]!)));
      const after = mean(codes.map((x) => councilMean(now[x]!)));
      // the place furthest behind moves the same way, so the end screen's "The place furthest
      // behind" row never says the opposite of the ending (playtest 11, must-fix 12)
      const low = { then: furthestBehind(model, then), now: furthestBehind(model, now) };
      return c.vs_2026 === "higher" ? after > before && low.now > low.then : after < before && low.now < low.then;
    }
    case "young_adults": {
      if (!then) return false;
      const codes = inArea(model, c.area);
      const before = mean(codes.map((x) => then[x]?.young ?? 0));
      const after = mean(codes.map((x) => now[x]?.young ?? 0));
      return c.vs_2026 === "held" ? after >= before : after < before;
    }
    case "measure": {
      if (!then) return false;
      const codes = inArea(model, c.area);
      const diff = measureMean(now, c.measure, codes) - measureMean(then, c.measure, codes);
      const by = c.by ?? 0;
      return c.vs_2026 === "up" ? diff > by || (by > 0 && diff >= by) : -diff > by || (by > 0 && -diff >= by);
    }
    case "wales": {
      if (!then) return false;
      const codes = inArea(model);
      const diff = mean(codes.map((x) => councilMean(now[x]!))) - mean(codes.map((x) => councilMean(then[x]!)));
      const by = c.by ?? 0;
      return c.vs_2026 === "better" ? diff > by || (by > 0 && diff >= by) : -diff > by || (by > 0 && -diff >= by);
    }
    case "projects": {
      const n = state.projects.filter((p) => p.status === "working" && (!c.tier || model.projects.find((d) => d.id === p.project)?.tier === c.tier)).length;
      return within(n, c, 1);
    }
    case "links_upgraded": return within(linksUpgraded(model, state), c, 1);
    case "risks_landed": {
      const bad = state.events.filter((e) => !model.events.find((d) => d.id === e.event)?.good).length;
      return bad >= c.at_least;
    }
    case "elections_lost": return state.election.records.filter((r) => r.result === "lost").length >= c.at_least;
    case "deals_kept": return state.deals.filter((d) => d.kept === true).length >= c.at_least;
    case "keystone_finished_after": {
      const late = state.projects.filter((p) => p.status === "working" && model.projects.find((d) => d.id === p.project)?.keystone
        && yearOfStep(model, p.readyStep + 1) > c.year);
      return late.length >= c.at_least;
    }
    case "events_prepared": {
      const isOutside = (id: string) => {
        const def = model.events.find((d) => d.id === id);
        return def?.origin === "outside" && !def.good;
      };
      // Met ready: landed only where it was not called off, or called off everywhere it was warned.
      const landed = state.events.filter((e) => isOutside(e.event));
      const calledOff = metReady(state, true).filter((m) => isOutside(m.event)).length;
      const total = landed.length + calledOff;
      // A game with no outside trouble prepared for nothing: the ending is not earned.
      if (total === 0) return false;
      return (landed.filter((e) => e.prepared).length + calledOff) / total >= c.share;
    }
    case "no_council_lower": {
      if (!then) return false;
      return inArea(model).every((x) => !now[x] || !then[x] || councilMean(now[x]!) >= councilMean(then[x]!));
    }
    case "event_landed": return state.events.some((e) => e.event === c.event);
    case "result": return scores(model, state).band === c.band;
  }
}

/** Do all of them hold? An empty list holds (the fallback ending). */
export function allEndHold(model: BoardModel, state: BoardState, cs: readonly EndCondition[]): boolean {
  return cs.every((c) => endHolds(model, state, c));
}
