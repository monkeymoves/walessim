/**
 * The ending's evidence lines (docs/design/v2-board.md 16.5.3): each one true of the board it reads,
 * with the words a council, a project and a flood give a line or a letter (`Slots`), and the
 * fairness gap the gap lines and chapters share. Split from endings.ts, which builds the end screen.
 */
import { siteCouncil, siteCouncils } from "./conditions";
import { inArea } from "./areas";
import { riverAt } from "./events";
import { furthestBehind } from "./end-conditions";
import { councilMean, fairnessGap } from "./score";
import { isRiverEvent, shownYear } from "./story-terms";
import { eventRiverAt, townOf } from "./story-places";
import type { BoardModel, BoardState, CouncilCode, EvidenceDef, EvidenceLine, ProjectDef, ProjectState, Text } from "./types";

export const nameOf = (model: BoardModel, code: CouncilCode): Text => model.councils.find((c) => c.code === code)?.name ?? { en: code, cy: code };
/** The year a project opened, as its build card gave it ("Working from Spring 2035"): the step after `readyStep`. */
const yearReady = (model: BoardModel, readyStep: number): number => shownYear(model, readyStep + 1);
export const projectDefOf = (model: BoardModel, p: ProjectState): ProjectDef | undefined => model.projects.find((d) => d.id === p.project);
export type Slots = Record<string, Text | string | number>;

/** How far a council's mean moved since 2026 (signed). */
export function meanChange(state: BoardState, c: CouncilCode): number {
  const then = state.history[0]?.councils[c];
  return councilMean(state.councils[c]!) - (then ? councilMean(then) : councilMean(state.councils[c]!));
}

/** A council's own words: its name, its town, its place and its river. */
export function placeSlots(model: BoardModel, code: CouncilCode): Slots {
  const town = townOf(model, code);
  const place = model.places.find((x) => x.council === code);
  const river = riverAt(model, code);
  return { council: nameOf(model, code), town, place: place?.name ?? town, ...(river ? { river } : {}) };
}

/** A project's words: where it stands, its name and the year it opened. */
export function projectSlots(model: BoardModel, p: ProjectState, code: CouncilCode): Slots {
  const def = projectDefOf(model, p);
  return { ...placeSlots(model, code), ...(def ? { project: def.name, year: yearReady(model, p.readyStep) } : {}) };
}

/** River floods that hit a council, in order of time. */
const floodsAt = (model: BoardModel, state: BoardState, code: CouncilCode) =>
  state.events.filter((e) => e.councils.includes(code) && isRiverEvent(model, e.event) && !model.events.find((d) => d.id === e.event)?.good);

/**
 * One evidence line, true of the board it reads:
 * - `measure_change`: the flagged council whose measure (or all six together, with none named)
 *   moved most, and the line for its direction.
 * - `young_adults_change`: the same for young adults.
 * - `gap_change`: whether the fairness gap is narrower than in 2026.
 * - `project_standing`: a working project in a flagged council, the one the ending is about first,
 *   with its own council, name and opening year; else the council furthest behind, where nothing
 *   you built is working.
 * - `no_event_since`: the river council hit by the most floods (the one the ending's project
 *   guards when none were), with the year of its last flood; "up" when it has not flooded since
 *   the ending's project opened, or never flooded at all ({year} is then the first year).
 */
export function evidenceLine(model: BoardModel, state: BoardState, ev: EvidenceDef, about: (d: ProjectDef) => boolean = () => false, focus: CouncilCode | null = null): EvidenceLine {
  const then = state.history[0]?.councils;
  const codes = inArea(model, ev.area).filter((c) => state.councils[c]);
  const pick = (change: (c: CouncilCode) => number) => {
    const best = (focus && codes.includes(focus) ? focus : undefined)
      ?? [...codes].sort((a, b) => Math.abs(change(b)) - Math.abs(change(a)) || a.localeCompare(b))[0] ?? model.game.councils[0]!;
    return { code: best, up: change(best) >= 0, vars: placeSlots(model, best) };
  };
  let code: CouncilCode | null;
  let up: boolean;
  let vars: Slots;
  if (ev.kind === "gap_change") {
    code = null;
    up = gapClosed(model, state);
    vars = {};
  } else if (ev.kind === "young_adults_change") {
    ({ code, up, vars } = pick((c) => state.councils[c]!.young - (then?.[c]?.young ?? state.councils[c]!.young)));
  } else if (ev.kind === "measure_change") {
    const m = ev.measure;
    ({ code, up, vars } = pick((c) => (m ? state.councils[c]!.measures[m] - (then?.[c]?.measures[m] ?? state.councils[c]!.measures[m]) : meanChange(state, c))));
  } else if (ev.kind === "project_standing") {
    const def = (p: ProjectState) => projectDefOf(model, p);
    const fits = (p: ProjectState) => Number(!!def(p) && about(def(p)!));
    const atFocus = (p: ProjectState) => Number(!!focus && siteCouncils(model, p).includes(focus));
    const best = state.projects
      .filter((p) => p.status === "working" && siteCouncils(model, p).some((c) => codes.includes(c)))
      .sort((a, b) => fits(b) - fits(a) || atFocus(b) - atFocus(a) || Number(!!def(b)?.keystone) - Number(!!def(a)?.keystone) || (def(b)?.tier ?? 0) - (def(a)?.tier ?? 0)
        || a.readyStep - b.readyStep || a.id.localeCompare(b.id))[0];
    if (best) {
      code = (focus && codes.includes(focus) && siteCouncils(model, best).includes(focus) ? focus : undefined)
        ?? siteCouncils(model, best).find((c) => codes.includes(c)) ?? siteCouncil(model, best) ?? null;
      up = true;
      vars = code ? projectSlots(model, best, code) : {};
    } else {
      code = [...codes].sort((a, b) => councilMean(state.councils[a]!) - councilMean(state.councils[b]!) || a.localeCompare(b))[0] ?? null;
      up = false;
      vars = code ? placeSlots(model, code) : {};
    }
  } else {
    const rivered = codes.filter((c) => riverAt(model, c));
    const guard = state.projects.filter((p) => p.status === "working" && !!projectDefOf(model, p) && about(projectDefOf(model, p)!)).sort((a, b) => a.readyStep - b.readyStep)[0];
    const guarded = guard ? siteCouncils(model, guard).find((c) => rivered.includes(c)) : undefined;
    const lastStep = (c: CouncilCode) => floodsAt(model, state, c).slice(-1)[0]?.step ?? -1;
    code = [...rivered].sort((a, b) => floodsAt(model, state, b).length - floodsAt(model, state, a).length || lastStep(b) - lastStep(a)
      || Number(b === guarded) - Number(a === guarded) || codes.indexOf(a) - codes.indexOf(b))[0] ?? null;
    const last = code ? floodsAt(model, state, code).slice(-1)[0] : undefined;
    up = !last || (!!guard && last.step <= guard.readyStep);
    // the river of that flood, as its warning and the turning points named it (playtest 10, must-fix 7)
    const river = last && code ? eventRiverAt(model, last, code) : undefined;
    vars = code ? { ...placeSlots(model, code), ...(river ? { river } : {}), year: last ? shownYear(model, last.step) : model.game.first_year } : {};
  }
  return { council: code, say: { key: "board.ending.evidence", vars: { line: up ? ev.up : ev.down, ...vars } } };
}

/** Is the fairness gap no wider than in 2026? The one measure every gap line and gap chapter reads (score.ts `fairnessGap`). */
export function gapClosed(model: BoardModel, state: BoardState): boolean {
  const then = state.history[0]?.councils;
  return !!then && fairnessGap(model, state.councils) <= fairnessGap(model, then);
}

/**
 * The ways the chapters told the gap: "closed" for a term named by a chapter whose condition is the
 * gap closing (Closing the gap), "wider" for one whose condition is the gap widening (Two speeds).
 */
export function gapTold(model: BoardModel, state: BoardState): Set<"closed" | "wider"> {
  const out = new Set<"closed" | "wider">();
  for (const rec of state.story.chapters) {
    for (const c of model.chapters.find((d) => d.id === rec.chapter)?.when ?? []) if (c.kind === "gap") out.add(c.change);
  }
  return out;
}

/**
 * Would a gap line say the opposite of a chapter, or of the end screen's place furthest behind? A
 * chapter tells one term and the line the whole run, so "Closing the gap" and "the gap has grown"
 * can both be true, but read as a contradiction (playtest 9, must-fix 3). The gap is measured on the
 * lowest councils together, so it can close while the one furthest behind falls further (playtest
 * 11, must-fix 12). The end then leaves the gap line out: it says less, never the opposite.
 */
export function gapClashes(model: BoardModel, state: BoardState): boolean {
  const told = gapTold(model, state);
  const then = state.history[0]?.councils;
  const behindFell = !!then && furthestBehind(model, state.councils) < furthestBehind(model, then);
  return gapClosed(model, state) ? told.has("wider") || behindFell : told.has("closed");
}

/** True when every slot a line names has a value, so it can be said whole. */
export function sayable(line: EvidenceLine): boolean {
  const vars = line.say.vars ?? {};
  const text = vars.line as Text | undefined;
  if (!text) return false;
  return [...`${text.en} ${text.cy}`.matchAll(/\{(\w+)\}/g)].every((m) => vars[m[1]!] !== undefined);
}
