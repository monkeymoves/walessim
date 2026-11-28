/**
 * What the board records over time: explanation records (every change and its cause, for Why?)
 * and yearly frames (the time-lapse, then and now). Split from types-state.ts. Import these
 * through `./types` (engine) or `./api` (UI).
 */
import type { CouncilCode, EventId, Grade, GroupId, LawId, LinkId, LinkQuality, MeasureId, NodeId, PairId, PlaceId, ProjectId, RiskKind, RiskStep, RuleId, StartId } from "./types-model";
import type { CouncilQuantity } from "./types-rules";
import type { Momentum } from "./types-clock";
import type { ProjectState, Site } from "./types-state";

// ---------------------------------------------------------------------------
// Explanation records

/** What a Why? can be asked about. */
export type WhyQuantity = CouncilQuantity | "coins" | "fairness";

/** The first cause of a change. Spread keeps the first cause and adds `via`. */
export type Cause =
  | { kind: "project"; project: ProjectId; site: Site }
  | { kind: "pair"; pair: PairId; site: Site }
  | { kind: "event"; event: EventId }
  | { kind: "response"; event: EventId; response: string }
  | { kind: "law"; law: LawId }
  | { kind: "visit"; place: PlaceId; grade: Grade }
  | { kind: "start"; start: StartId }
  | { kind: "election"; year: number }
  /** Groups' moods and people moving (S3) with no single project behind them. */
  | { kind: "people"; group?: GroupId; expect?: true }
  /** Running costs, income and carry over. */
  | { kind: "budget" }
  /** No action: the board left alone. */
  | { kind: "drift" }
  /** A council on the rise or slipping (rule R2). */
  | { kind: "momentum" }
  /** A deal with a council, kept or broken (rule P6). */
  | { kind: "deal"; council: CouncilCode };

/**
 * One recorded contribution to a change. Every change is the sum of its contributions. When a
 * year closes the ledger folds: records of that year sharing a council, quantity, rule, cause and
 * link merge into one, keeping the first step (ADR 0007). Within the current year, records are
 * one per change.
 */
export interface Contribution {
  /** The step it happened in (after a fold, the first step of its year that it happened in). */
  step: number;
  /** The calendar year of that step. */
  year: number;
  /** null for Wales level quantities (coins, fairness). */
  council: CouncilCode | null;
  quantity: WhyQuantity;
  delta: number;
  rule: RuleId;
  cause: Cause;
  /** Set when it travelled along a link (S1 to S4): which link, and from where. */
  via?: { link: LinkId; from: NodeId };
}

// ---------------------------------------------------------------------------
// Frames (time-lapse, then and now)

export interface FrameCouncil {
  measures: Record<MeasureId, number>;
  young: number;
  backing: number;
  risks: Record<RiskKind, RiskStep>;
  momentum: Momentum;
}

/** Something that travelled along a link, for pulses and flowing dots. */
export interface Flow {
  link: LinkId;
  from: NodeId;
  to: NodeId;
  quantity: WhyQuantity;
  amount: number;
  rule: RuleId;
}

/** The board at one moment: May of a year, when the year before it closed. */
export interface Frame {
  step: number;
  year: number;
  councils: Record<CouncilCode, FrameCouncil>;
  projects: Pick<ProjectState, "id" | "project" | "site" | "level" | "status">[];
  linkQuality: Record<LinkId, LinkQuality>;
  /** Events that landed in the year that ended here. */
  events: { event: EventId; councils: CouncilCode[] }[];
  /** What travelled along links in the year that ended here (from the ledger). */
  flows: Flow[];
  coins: number;
  /** Fairness gap (section 4.1) in points out of 10. */
  fairness: number;
}
