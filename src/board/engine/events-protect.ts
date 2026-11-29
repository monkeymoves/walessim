/**
 * Protection: a warned event is called off in a council where it is protected when it is due
 * (Luke's decision, 28 Nov 2026, docs/design/luke-notes.md item 3: "Yes, cancel it"). The one
 * rule, written down in model/board/events.yaml's header:
 *
 * - Any event that is not good news is protected against in a council by its `prepared_by`
 *   projects: one of them working there (or upstream, for an event that travels down a river)
 *   calls it off there. This is the same for events from outside and events grown from the board.
 * - A grown event is also checked against its `trigger` again: where the trigger no longer holds
 *   (a project its trigger says must be missing is working there now, or what it grew from has
 *   eased), it is called off there too. The board grew it; the board can take it back.
 *
 * Good news is never called off. A called-off council leaves a `CalledOffRecord` with the projects
 * that stopped it; the councils left still take the event in full.
 */
import { allHold, projectsMatching } from "./conditions";
import { preparedHere } from "./events-land";
import type { BoardModel, BoardState, CalledOffRecord, CalledOffView, CouncilCode, EventDef, ProjectId, StoppedIn } from "./types";
import { stepsOf } from "./time";

/** Working projects (state ids) that a grown event's trigger says must be missing here, and are not. */
function triggerBlockers(model: BoardModel, state: BoardState, e: EventDef, code: CouncilCode): string[] {
  return e.trigger
    .filter((c): c is Extract<typeof c, { kind: "project" }> => c.kind === "project" && !!c.not)
    .flatMap((c) => projectsMatching(model, state, code, c).map((p) => p.id));
}

/**
 * Is this event called off in this council if it is due now? Null when it lands here; otherwise
 * the working projects (state ids) that stop it, empty when a grown event's trouble has eased.
 */
export function calledOffAt(model: BoardModel, state: BoardState, e: EventDef, code: CouncilCode): { by: string[] } | null {
  if (e.good) return null;
  const prepared = preparedHere(model, state, e, code);
  const grownGone = e.origin === "grown" && !allHold(model, state, code, e.trigger);
  if (prepared.length === 0 && !grownGone) return null;
  return { by: [...new Set([...prepared, ...(grownGone ? triggerBlockers(model, state, e, code) : [])])].sort() };
}

/** May a grown event be warned in this council now? Its trigger holds and nothing would call it off. */
export const exposed = (model: BoardModel, state: BoardState, e: EventDef, code: CouncilCode): boolean =>
  calledOffAt(model, state, e, code) === null;

/** Project ids (not state ids) of the given state ids, in order, once each. */
export function projectIdsOf(state: BoardState, ids: string[]): ProjectId[] {
  return [...new Set(ids.map((id) => state.projects.find((p) => p.id === id)?.project ?? id.split("@")[0]!))];
}

/** Where an event would be called off now, of the councils given, with the projects that stop it there. */
export function stoppedIn(model: BoardModel, state: BoardState, e: EventDef, councils: CouncilCode[]): StoppedIn[] {
  return councils.flatMap((council) => {
    const off = calledOffAt(model, state, e, council);
    return off ? [{ council, by: projectIdsOf(state, off.by) }] : [];
  });
}

/** Every event called off so far. */
export const calledOffRecords = (state: BoardState): CalledOffRecord[] => state.calledOff ?? [];

/** One warning met ready: an event due at a step, the councils something built called it off in, and what (project ids). */
export interface MetReady { event: string; step: number; councils: CouncilCode[]; by: ProjectId[] }

/**
 * Warnings met ready by something built, one per event and step (a grown event whose trouble only
 * eased is not counted: nothing was built against it). `everywhere`: only those that landed nowhere.
 */
export function metReady(state: BoardState, everywhere = false): MetReady[] {
  const out = new Map<string, MetReady>();
  for (const r of calledOffRecords(state)) {
    if (r.by.length === 0) continue;
    if (everywhere && state.events.some((e) => e.event === r.event && e.step === r.step)) continue;
    const key = `${r.event}@${r.step}`;
    const m = out.get(key) ?? { event: r.event, step: r.step, councils: [], by: [] };
    m.councils.push(r.council);
    m.by = [...new Set([...m.by, ...projectIdsOf(state, r.by)])];
    out.set(key, m);
  }
  return [...out.values()].sort((a, b) => a.step - b.step || a.event.localeCompare(b.event));
}

/** Events called off in the last year (the player's slip), newest first, one view per event and step. */
export function recentCalledOff(model: BoardModel, state: BoardState): CalledOffView[] {
  const since = state.step - Math.max(1, stepsOf(model, 1));
  const recent = calledOffRecords(state).filter((r) => r.step >= since);
  const keys = [...new Set(recent.map((r) => `${r.event}@${r.step}`))];
  return keys.map((key) => {
    const rows = recent.filter((r) => `${r.event}@${r.step}` === key);
    const { event, step } = rows[0]!;
    const e = model.events.find((d) => d.id === event);
    const landed = state.events.find((x) => x.event === event && x.step === step)?.councils ?? [];
    return { event, name: e?.name ?? { en: event, cy: event }, step, stopped: rows.map((r) => ({ council: r.council, by: projectIdsOf(state, r.by) })), landed: [...landed] };
  }).sort((a, b) => b.step - a.step || a.event.localeCompare(b.event));
}
