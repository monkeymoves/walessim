/**
 * The end (docs/design/v2-board.md sections 5.4 and 8): which named Wales the player built, three
 * evidence lines from the board, both scores against the same Wales on autopilot, the council
 * that changed most and its letter, and the nearest Wales the player did not build.
 *
 * Player text is the model's: evidence lines, names and letters are `Text` with slots, and the
 * engine passes the slot values ({council}, {town}, {year}, {project}, {river}) in `Say.vars`.
 * Every line names the council and project it is really about: a slot is left out rather than
 * filled with a stand-in, and a line with an empty slot is not said (`sayable`).
 */
import { siteCouncil, siteCouncils } from "./conditions";
import { inArea } from "./areas";
import { allEndHold } from "./end-conditions";
import { evidenceLine, gapClashes, meanChange, nameOf, placeSlots, projectDefOf, projectSlots, sayable, type Slots } from "./endings-evidence";
import { autopilotScores, ghostFrame, nearestNotBuilt } from "./endings-not-built";
import { councilMean, lowestCouncils, scores } from "./score";
import { story } from "./story";
import type { BoardModel, BoardState, CouncilCode, Ending, EndingDef, Grade, LetterDef, PlaceId, ProjectDef, ProjectState, Scores, Text } from "./types";
import { endKeystone } from "./types";

/** The first ending by priority whose conditions all hold. One ending has none, so one always fits. */
export function pickEnding(model: BoardModel, state: BoardState): EndingDef {
  const sorted = [...model.endings].sort((a, b) => a.priority - b.priority);
  return sorted.find((e) => allEndHold(model, state, e.when)) ?? sorted[sorted.length - 1]!;
}

/** Councils by how far their mean moved from 2026, most first (ties by code). */
export function mostChanged(model: BoardModel, state: BoardState): CouncilCode[] {
  const then = state.history[0]?.councils;
  const move = (c: CouncilCode) => Math.abs(councilMean(state.councils[c]!) - (then?.[c] ? councilMean(then[c]!) : councilMean(state.councils[c]!)));
  return model.game.councils.filter((c) => state.councils[c]).sort((a, b) => move(b) - move(a) || a.localeCompare(b));
}

/** The step a council first tipped to rising, from the yearly frames, or null. */
export function firstRise(state: BoardState, code: CouncilCode): number | null {
  return state.history.find((f) => f.councils[code]?.momentum === "rising")?.step ?? null;
}

/**
 * The project that stands for a council in its letter: one the ending is about first (`about`);
 * then, where the council turned a corner, one that opened by then, since letters tell how a place
 * turned ("It started to turn with ..."; playtest 9: "Station quarter in 2045" for a council that
 * turned in 2030); then the highest tier; then the earliest to open.
 */
function namedProject(model: BoardModel, state: BoardState, code: CouncilCode, about: (d: ProjectDef) => boolean = () => false): ProjectState | undefined {
  const def = (p: ProjectState) => projectDefOf(model, p);
  const tier = (p: ProjectState) => def(p)?.tier ?? 0;
  const fits = (p: ProjectState) => Number(!!def(p) && about(def(p)!));
  const rose = firstRise(state, code);
  const byRise = (p: ProjectState) => Number(rose !== null && p.readyStep + 1 <= rose);
  return state.projects
    .filter((p) => p.status !== "building" && siteCouncils(model, p).includes(code))
    .sort((a, b) => fits(b) - fits(a) || byRise(b) - byRise(a) || tier(b) - tier(a) || a.readyStep - b.readyStep || a.id.localeCompare(b.id))[0];
}

/**
 * What an ending is about, from its own conditions: its keystone; the project an event it needs
 * was set off by (The gamble's big employer); or a faster line for an ending about upgraded lines.
 */
function endingAbout(model: BoardModel, e: EndingDef): (d: ProjectDef) => boolean {
  const key = e.when.find((c) => c.kind === "keystone");
  if (key?.kind === "keystone") {
    const id = endKeystone(model, key);
    return (d) => d.id === id;
  }
  const landed = e.when.find((c) => c.kind === "event_landed");
  if (landed?.kind === "event_landed") {
    const ids = (model.events.find((d) => d.id === landed.event)?.trigger ?? []).flatMap((c) => (c.kind === "project" && c.project && !c.not ? [c.project] : []));
    if (ids.length) return (d) => ids.includes(d.id);
  }
  if (e.when.some((c) => c.kind === "links_upgraded")) return (d) => d.effects.some((x) => x.kind === "link_quality");
  return () => false;
}

/**
 * The council a letter comes from: the place the ending is about. Its keystone's council; where
 * the event it needs landed; the one of the three places furthest behind in 2026 that moved most
 * the ending's way; the flagged council whose young adults moved most the ending's way; for an
 * ending named by the result (the collapse and the triumph), the council that moved most that way;
 * the council of the latest keystone. Otherwise the council that changed most.
 */
export function letterFrom(model: BoardModel, state: BoardState, built: EndingDef): CouncilCode {
  const then = state.history[0]?.councils;
  const most = (codes: CouncilCode[], by: (c: CouncilCode) => number) =>
    [...codes].filter((c) => state.councils[c]).sort((a, b) => by(b) - by(a) || a.localeCompare(b))[0];
  for (const c of built.when) {
    if (c.kind === "keystone") {
      const p = state.projects.find((x) => x.project === endKeystone(model, c) && x.status === "working");
      const at = p && siteCouncil(model, p);
      if (at) return at;
    }
  }
  for (const c of built.when) {
    if (c.kind === "event_landed") {
      const at = state.events.filter((e) => e.event === c.event).slice(-1)[0]?.councils[0];
      if (at) return at;
    }
  }
  for (const c of built.when) {
    if (c.kind === "lowest_three" && then) {
      const low = lowestCouncils(model, then, 3);
      const at = most(low, (x) => (c.vs_2026 === "higher" ? 1 : -1) * meanChange(state, x));
      if (at) return at;
    }
    if (c.kind === "young_adults" && then) {
      const at = most(inArea(model, c.area), (x) => (c.vs_2026 === "held" ? 1 : -1) * (state.councils[x]!.young - (then[x]?.young ?? state.councils[x]!.young)));
      if (at) return at;
    }
    if (c.kind === "result" && then) {
      const at = most(inArea(model), (x) => (c.band.endsWith("worse") ? -1 : 1) * meanChange(state, x));
      if (at) return at;
    }
  }
  if (built.when.some((c) => c.kind === "keystone_finished_after" || c.kind === "keystones")) {
    const late = state.projects.filter((p) => p.status === "working" && projectDefOf(model, p)?.keystone).sort((a, b) => b.readyStep - a.readyStep)[0];
    const at = late && siteCouncil(model, late);
    if (at) return at;
  }
  return mostChanged(model, state)[0] ?? model.game.councils[0]!;
}

/**
 * The council an ending about an event is about: where that event last landed (The gamble: where the
 * big employer left). Its evidence lines read that council, so the ending names one place, not three
 * (playtest 9: "opened in Merthyr Tydfil", "Blaenau Gwent found new work"). Null for other endings.
 */
export function focusOf(model: BoardModel, state: BoardState, built: EndingDef): CouncilCode | null {
  for (const c of built.when) {
    if (c.kind !== "event_landed") continue;
    const at = state.events.filter((e) => e.event === c.event).slice(-1)[0]?.councils[0];
    if (at && state.councils[at]) return at;
  }
  return null;
}

/**
 * The council an ending about the places furthest behind is about: the one the end screen's record
 * row names, the furthest behind in 2026 for an ending where they came up (The comeback), the
 * furthest behind in 2050 for one where they fell back (Two countries). The condition makes it move
 * the ending's way (end-conditions.ts `lowest_three`), so the evidence names a council that did
 * (playtest 11, must-fix 12). Null for other endings.
 */
export function behindOf(model: BoardModel, state: BoardState, built: EndingDef): CouncilCode | null {
  const c = built.when.find((x) => x.kind === "lowest_three");
  const then = state.history[0]?.councils;
  if (c?.kind !== "lowest_three" || !then) return null;
  return lowestCouncils(model, c.vs_2026 === "higher" ? then : state.councils, 1)[0] ?? null;
}

/** Place visits made, from the ledger (a visit's grade is on its cause). */
function visitsMade(state: BoardState): { place: PlaceId; grade: Grade }[] {
  const out: { place: PlaceId; grade: Grade }[] = [];
  const seen = new Set<string>();
  for (const c of state.ledger) {
    if (c.cause.kind !== "visit") continue;
    const key = `${c.step}:${c.cause.place}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ place: c.cause.place, grade: c.cause.grade });
  }
  return out;
}

/**
 * The slots a letter reads beyond its place and project: how work in its council stands against
 * 2026, as The gamble's first evidence line reads it (`measure_change` on work: found new work at
 * 2026 or above, lower below). `{work_back_in}` is the council's name when work there came back,
 * `{work_fell_in}` when it did not; only one is ever filled, so a letter that says the town is still
 * picking up the pieces is never read beside "found new work" (playtest 10, must-fix 8).
 */
function workSlots(model: BoardModel, state: BoardState, code: CouncilCode): Slots {
  const now = state.councils[code]?.measures.work;
  const then = state.history[0]?.councils[code]?.measures.work ?? now;
  if (now === undefined || then === undefined) return {};
  return now - then >= 0 ? { work_back_in: nameOf(model, code) } : { work_fell_in: nameOf(model, code) };
}

/** The parts of a letter always shown; only `named` may be left out, when it has no project. */
const shownParts = (l: LetterDef): Text[] => [l.salutation, l.body, l.signoff];

/**
 * Does a letter fit what this game can say? Its salutation, body and sign-off must have every slot
 * filled, as an evidence line must (`sayable`): so a letter whose words need work to have come back
 * fits only a game where it did.
 */
export function letterSayable(l: LetterDef, slots: Record<string, unknown>): boolean {
  return shownParts(l).every((t) => [...`${t.en} ${t.cy}`.matchAll(/\{(\w+)\}/g)].every((m) => slots[m[1]!] !== undefined));
}

/**
 * The letters that fit an ending and the lower of the two scores (or either), in the order this
 * game offers them: rotated by the game's seed, so different games open on different letters.
 * With `slots`, only letters this game can say whole (`letterSayable`). The end screen shows the
 * first one this device has not read yet.
 */
export function letterChoices(model: BoardModel, state: BoardState, built: EndingDef, lower: Scores["lower"], slots?: Record<string, unknown>): LetterDef[] {
  const fit = model.letters.filter((l) => l.ending === built.id && (l.lower === lower || l.lower === "either") && (!slots || letterSayable(l, slots)));
  if (fit.length === 0) return [];
  const k = Math.abs(state.seed) % fit.length;
  return [...fit.slice(k), ...fit.slice(0, k)];
}

/** API: the named ending and everything the end screen shows. */
export function ending(model: BoardModel, state: BoardState): Ending {
  const built = pickEnding(model, state);
  const own = scores(model, state);
  const changed = mostChanged(model, state);
  const about = endingAbout(model, built);
  const from = letterFrom(model, state, built);
  // a letter names the ending's own kind of project when the ending has one, or none at all
  const near = namedProject(model, state, from, about);
  const nearDef = near && projectDefOf(model, near);
  const named = near && (!model.projects.some(about) || (nearDef && about(nearDef))) ? near : undefined;
  const slots: Slots = { ...(named ? projectSlots(model, named, from) : placeSlots(model, from)), ...workSlots(model, state, from) };
  const letter = letterChoices(model, state, built, own.lower, slots)[0];
  const other = nearestNotBuilt(model, state, built);
  const focus = focusOf(model, state, built) ?? behindOf(model, state, built);
  const clash = gapClashes(model, state);
  return {
    id: built.id, name: built.name, summary: built.summary,
    evidence: built.evidence.filter((ev) => !(ev.kind === "gap_change" && clash))
      .map((ev) => evidenceLine(model, state, ev, about, focus)).filter(sayable).slice(0, 3),
    scores: own,
    autopilot: autopilotScores(model, state),
    mostChanged: changed.slice(0, 3),
    letter: { from, letter: letter?.id ?? "", slots },
    notBuilt: { id: other.id, name: other.name, say: { key: "board.ending.not_built", vars: { line: other.not_built, ending: other.name } }, frame: ghostFrame(model, state, other) },
    visits: visitsMade(state),
    story: story(model, state),
  };
}
