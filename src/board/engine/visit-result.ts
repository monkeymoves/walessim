/**
 * What a place visit did, for the result card (Luke's notes, item 4: "often no clue success or
 * not"). Read from the state before the visit and the state after it, so every number on the card
 * is the one the engine used: the grade and its reason (`visitReading` on the state the visit was
 * graded on), the factor the project it scales now works at there (rule V1, `projectGradeFactor`),
 * and the changes the visit wrote to the ledger (backing in that council, and the option's own
 * effects). Changes nothing.
 */
import { scaledProject } from "./actions";
import { projectGradeFactor } from "./held";
import { visitReading, type VisitBecause } from "./places";
import type { Action, BoardModel, BoardState, CouncilCode, Grade, PlaceId, ProjectId, WhyQuantity } from "./types";

type VisitAction = Extract<Action, { kind: "visit" }>;

export interface VisitResult {
  place: PlaceId;
  council: CouncilCode;
  grade: Grade;
  because: VisitBecause;
  /** The project the grade scales, standing there, and the factor it now works at (rule V1). Null when none stands there yet. */
  project: { id: ProjectId; factor: number } | null;
  /** When no project stands there: the place's own project, which a visit could have scaled. */
  noProject: ProjectId | null;
  /** Backing moved in the visited council by this visit (rule V1 and the option's own effects), and backing there now. */
  backing: { delta: number; now: number };
  /** The visit's other changes, as the ledger holds them (the option's effects). */
  changes: { council: CouncilCode | null; quantity: WhyQuantity; delta: number }[];
}

/** The result of `action`, made on `before`, giving `after`. Null when the visit was not made (no offer for it in `before`). */
export function visitResult(model: BoardModel, before: BoardState, after: BoardState, action: VisitAction): VisitResult | null {
  const place = model.places.find((p) => p.id === action.place);
  const offer = before.pending.find((p) => p.kind === "visit" && p.place === action.place);
  if (!place || !offer || offer.kind !== "visit") return null;
  const reading = visitReading(model, before, place, action.picks);
  const p = scaledProject(model, after, place, offer.offeredBy);
  const own = after.ledger.slice(before.ledger.length).filter((c) => c.cause.kind === "visit" && c.cause.place === place.id);
  const backing = own.filter((c) => c.quantity === "backing" && c.council === offer.council).reduce((s, c) => s + c.delta, 0);
  return {
    place: place.id,
    council: offer.council,
    grade: reading.grade,
    because: reading.because,
    project: p ? { id: p.project, factor: projectGradeFactor(model, p) } : null,
    noProject: p ? null : ("project" in offer.offeredBy ? offer.offeredBy.project : place.scales) ?? null,
    backing: { delta: Math.round(backing * 1e4) / 1e4, now: after.councils[offer.council]?.backing ?? 0 },
    changes: own.filter((c) => !(c.quantity === "backing" && c.council === offer.council)).map((c) => ({ council: c.council, quantity: c.quantity, delta: c.delta })),
  };
}
