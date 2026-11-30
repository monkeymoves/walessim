/**
 * What the API returns to the UI: options, previews, reports, Why?, forecasts, council and
 * election views, the ending. Read only views, recomputed from model and state.
 */
import type {
  BranchId, CouncilCode, CouncilFlag, EndingId, Grade, GroupId, Honesty, IndicatorId, LetterId, LinkId,
  LinkKind, LinkQuality, MeasureId, NodeId, PlaceId, ProjectId, RiskKind, RiskStep, RuleId, SourceId, Text, Tier,
} from "./types-model";
import type { Condition } from "./types-content";
import type { AreaId } from "./types-board";
import type { Action, ElectionResult, ProjectState, Say } from "./types-state";
import type { Cause, Contribution, Frame, WhyQuantity } from "./types-records";
import type { Deal, Momentum, Story } from "./types-clock";

/** The forecast and protection views live in types-forecast.ts. */
export * from "./types-forecast";

// ---------------------------------------------------------------------------
// Options and previews

/** Why an action cannot be taken now. */
export type Blocker =
  | { kind: "coins"; need: number; have: number }
  /**
   * A condition that does not hold, and the `requires` (or other) rule card that sets it. For a
   * `project` condition with `at_least`, `have` is how many match now (a gate's "1 of 2").
   */
  | { kind: "needs"; condition: Condition; rule: RuleId; have?: number }
  | { kind: "already_here" }
  /** One of each keystone a game (sections 5.3 and 16.3.5): this one stands or is being built somewhere. */
  | { kind: "one_keystone" }
  | { kind: "max_level" }
  /** A project still being built cannot be made bigger until it works (from the step after `readyStep`). */
  | { kind: "still_building"; readyStep: number }
  /** A keystone started now would not be finished by 2050. */
  | { kind: "too_late"; lastStep: number }
  /** No law change before the first election, in `year` (game.yaml `law_changes_first_term`, the fun round). */
  | { kind: "laws_closed"; year: number }
  | { kind: "law_changes_used" }
  | { kind: "phase"; phase: string }
  | { kind: "not_offered" };

export interface ActionOption {
  action: Action;
  allowed: boolean;
  blockers: Blocker[];
  /** Coins it costs now (0 for laws, free projects and visits). */
  cost: number;
  /** For builds and upgrades: years to build, the step at whose end it starts working, and that year. */
  buildYears?: number;
  readyStep?: number;
  readyYear?: number;
  project?: ProjectId;
  branch?: BranchId;
  tier?: Tier;
}

/** One expected change from an action, at "about" precision. */
export interface PreviewChange {
  council: CouncilCode;
  quantity: WhyQuantity;
  delta: number;
  /** The year it is expected to be felt. */
  year: number;
  rule: RuleId;
  via?: { link: LinkId; from: NodeId };
}

export interface Preview {
  action: Action;
  allowed: boolean;
  blockers: Blocker[];
  cost: number;
  coinsAfter: number;
  changes: PreviewChange[];
  /** Links that light up on the map. */
  links: LinkId[];
  /** Councils the effect reaches (including the site). */
  councils: CouncilCode[];
  /** Pairs it completes or breaks, side effects to warn about. */
  notes: Say[];
}

// ---------------------------------------------------------------------------
// Why?

/**
 * One reason behind a change: a council, a quantity, when, the size, the first cause, the link
 * it travelled, and the rule card it ends at. `why()` returns them largest first.
 */
export interface Why {
  council: CouncilCode | null;
  quantity: WhyQuantity;
  /** The first step in the span it happened in. */
  step: number;
  /** The calendar year of that step. */
  year: number;
  delta: number;
  cause: Cause;
  via?: { link: LinkId; from: NodeId; kind: LinkKind };
  rule: RuleId;
  /** The plain sentence: the rule's note, filled. */
  say: Say;
  honesty: Honesty;
  sources: SourceId[];
  /** The raw records summed into this reason. */
  parts: Contribution[];
}

/** A Why? asks about a span of steps, inclusive: the UI offers this year, this term and since 2026. */
export interface WhyTarget {
  council?: CouncilCode;
  measure: WhyQuantity;
  fromStep: number;
  toStep: number;
}

// ---------------------------------------------------------------------------
// Steps, stops, reports and the forecast

/** One line of a year or term report: a council and a cause, with its Why?. */
export interface ReportLine {
  council: CouncilCode | null;
  quantity: WhyQuantity;
  delta: number;
  say: Say;
  why: Why;
}

/** Coins in one step. `income` includes coin effects; `charges` the care bill and other charges. */
export interface CoinsReport {
  before: number;
  income: number;
  running: number;
  charges: number;
  after: number;
  /** Coins not paid this step because the purse was full (B1 `purse_max`). Always set by the engine. */
  lost?: number;
}

// ---------------------------------------------------------------------------
// Council and election views

export type Mood = "unhappy" | "uneasy" | "content" | "pleased";

export interface CouncilView {
  code: CouncilCode;
  name: Text;
  flags: CouncilFlag[];
  measures: {
    id: MeasureId;
    score: number;
    /** The 2026 seed score (real data turned to 0 to 10). */
    seed: number;
    /** Change since the last yearly frame. */
    change: number;
    honesty: Honesty;
  }[];
  /** The real 2026 figures, unchanged all game. */
  real: { indicator: IndicatorId; name: Text; value: number; unit: Text; year: string; source: SourceId; measure: MeasureId | null }[];
  people: { pop: number; young: number; age65: number; honesty: Honesty };
  backing: number;
  backs: boolean;
  groups: { group: GroupId; name: Text; share: number; mood: Mood; reason?: Say }[];
  risks: Record<RiskKind, RiskStep>;
  links: { link: LinkId; kind: LinkKind; other: NodeId; direction: "in" | "out" | "both"; share?: number; quality?: LinkQuality; name?: Text }[];
  projects: ProjectState[];
  /** The two weakest measures, as "what it is asking for" (rule P7 `asked_count`). */
  asking: MeasureId[];
  /**
   * What holds Backing here and the lever to move it (playtest 10 must-fix 4): how much better than
   * four years ago people expect what they care about to be (rule P1), and the cheapest builds here
   * that lift what it asks for, each worth P7 `points` of Backing once working (levers.ts).
   */
  lever: CouncilLever;
  /** Rising, steady or slipping (rule R2). */
  momentum: Momentum;
  /** The first project placed here now gets the fresh start (rule R3). */
  freshStart: boolean;
  /** The open deal with this council, if any (rule P6). */
  deal: Deal | null;
  /** A place visit offered here now, if any. */
  visit: PlaceId | null;
}

/** One map group's count at an election (map-groups.ts): how many of its councils back you, and whether most do. */
export interface GroupCount {
  id: AreaId;
  name: Text;
  backers: number;
  councils: number;
  /** The share of its people whose councils back you, 0 to 1. */
  people: number;
  /** The part backs you: councils holding more than half its people do (ADR 0020). */
  backs: boolean;
}

export interface ElectionView {
  year: number;
  /** True when this view is a result (held); false for a projection mid term. */
  held: boolean;
  councils: { code: CouncilCode; backing: number; backs: boolean; peopleShare: number }[];
  backers: number;
  councilCount: number;
  /** Share of people in backing councils, 0 to 1. */
  peopleShare: number;
  result: ElectionResult;
  /** What the result means for the next four years. */
  says: Say[];
  /** The next election year, or null after 2046. */
  nextYear: number | null;
  /** Each map group's count, in map order ("North West: 2 of 3"); empty on a board without map groups (map-groups.ts). */
  groups: GroupCount[];
  /** Map groups where most councils must back you for a strong win; 0 without map groups. */
  /** Parts that must back you for a win (0 without map groups or P4 `win_groups`). */
  groupsForWin: number;
  groupsForStrongWin: number;
}

// ---------------------------------------------------------------------------
// The end

export type ResultBand = "much_worse" | "worse" | "little_worse" | "same" | "little_better" | "better" | "much_better";
/** Every result band, worst first: one list for the model shapes (an ending's `result` condition) and the type. */
export const RESULT_BANDS: readonly ResultBand[] = ["much_worse", "worse", "little_worse", "same", "little_better", "better", "much_better"];

export interface Scores {
  /** Life in your years, 0 to 100: the mean over the yearly frames played. */
  life: number;
  /** Left for 2050, 0 to 100. */
  left: number;
  lower: "life" | "left";
  /** The result. 16.3.6: the result is Left for 2050 (score.ts, package 9, switches it from the lower of the two). */
  result: number;
  /** The 2026 board on the same scale, for "than you found it". */
  start: number;
  band: ResultBand;
}

export interface EvidenceLine {
  say: Say;
  council: CouncilCode | null;
  why?: Why;
}

export interface Ending {
  id: EndingId;
  name: Text;
  summary: Text;
  evidence: EvidenceLine[];
  scores: Scores;
  /** The same game number played on autopilot. */
  autopilot: Scores;
  /** The three councils that changed most, most first. */
  mostChanged: CouncilCode[];
  letter: { from: CouncilCode; letter: LetterId; slots: Record<string, Text | string | number> };
  /** The nearest ending the player's branches could have reached. */
  notBuilt: { id: EndingId; name: Text; say: Say; frame: Frame | null };
  /** Place visits made, for the end screen. */
  visits: { place: PlaceId; grade: Grade }[];
  /** The chapters and turning points (16.5). */
  story: Story;
}

/** One build that answers what a council asks for (rule P7). */
export interface LeverBuild {
  project: ProjectId;
  measure: MeasureId;
  cost: number;
  /** The year it would start working, and so start lifting Backing. */
  readyYear: number;
  /** True when it can be built now; otherwise `short` coins short, or blocked for another reason. */
  allowed: boolean;
  short: number;
}

/** What holds a council's Backing, and the lever a player can pull there (levers.ts). */
export interface CouncilLever {
  /** Points better than four years ago people now expect (rule P1 `expect_points`, `expect_rise`, `loss_eases`). */
  expects: number;
  /** Backing a build that answers what it asks for adds once working (P7 `points`), and over how many years it fades. */
  points: number;
  years: number;
  /** The cheapest answering builds here (up to three), quickest first among equal cost. Empty without P7. */
  builds: LeverBuild[];
}
