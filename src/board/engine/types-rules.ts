/**
 * The board model, part 2: rule cards (ADR 0002 plus ADR 0005) and the rule ids the engine reads
 * by name. Split from types-model.ts. Import these through `./types` (engine) or `./api` (UI).
 * Rule numbers that change balance are rule card params (`BoardRule.params`), never code.
 */
import type { Condition } from "./types-content";
import type { BranchId, Confidence, EvidenceGrade, LinkKind, Level, MeasureId, ProjectId, RuleId, SourceId, Text, Tier } from "./types-model";

/** ADR 0002 kinds the board uses, plus `spread` and `requires` from ADR 0005. */
export type BoardRuleKind = "linear" | "saturating" | "stock" | "threshold" | "spread" | "requires";
export type RuleTheme = "spread" | "budget" | "people" | "projects" | "events" | "score" | "growth";

export interface BoardParam {
  default: number;
  min: number;
  max: number;
  unit: Text;
  adjustable: boolean;
  /** Marked (tune) in the design: set by the balance bots. */
  tune?: boolean;
  placeholder?: boolean;
}

/** What a quantity on a council can be, as a rule input or output. */
export type CouncilQuantity = MeasureId | "young_adults" | "backing" | "risk_flood" | "risk_tip" | "risk_employer";

/**
 * A `spread` rule (ADR 0005): a change at one end of a link moves a quantity at the other end,
 * one hop only, `lag_years` later.
 * - `travel`: "to_home" runs from the work end to the home end of a commute link (S1, S2);
 *   "towards_better" moves people from the lower to the higher end (S3); "downstream" (S4).
 * - `weight`: what each link contributes: the commute share, the fallback strength step, or 1.
 * - `blocked_by_tags`: project tags at the receiving council that block the rule there (S2 by homes).
 * - `only_from_projects`: only changes caused by projects count as input (S1: new jobs).
 */
export interface SpreadSpec {
  links: LinkKind[];
  travel: "to_home" | "to_work" | "towards_better" | "downstream" | "both_ways";
  input: CouncilQuantity;
  output: CouncilQuantity;
  sign: 1 | -1;
  weight: "share" | "strength" | "one";
  quality_multiplies: boolean;
  /** Years between the change and its echo (S4: 2). Informational: S4 lands through effects' `after_years`. */
  lag_years: number;
  blocked_by_tags?: string[];
  only_from_projects?: boolean;
}

/** A `requires` rule (ADR 0005): something must stand before a project, tier or level is open. */
export interface RequiresSpec {
  applies_to: { project?: ProjectId; branch?: BranchId; tier?: Tier; level?: Level };
  /** All must hold. Condition is defined in types-content.ts. */
  needs: Condition[];
}

/** One rule card under model/board/rules/, or generated at build from tree and project needs. */
export interface BoardRule {
  id: RuleId;
  theme: RuleTheme;
  name: Text;
  /** One plain sentence, the last line of every Why? that ends here. */
  note: Text;
  kind: BoardRuleKind;
  params: Record<string, BoardParam>;
  /** Years between cause and effect, shown in the rule book. */
  lag_years?: number;
  sources: SourceId[];
  confidence: Confidence;
  evidence: EvidenceGrade;
  /** True for a design choice with no evidence behind its size (player label "game rule"). */
  game_rule: boolean;
  spread?: SpreadSpec;
  requires?: RequiresSpec;
}

/**
 * Rule ids the engine reads by name, and their params. Content may add rules; the phase 1 ids must
 * exist. Params named here are the contract between model/board/rules/*.yaml and the engine.
 * Every rate is per year and every span is in years (ADR 0007); time.ts turns them into steps.
 *
 * The phase 2 cards (R1 to R4, E2, P6) are switched on one card at a time (docs/design/v2-board.md
 * section 16.7): a model without the card behaves as before. Read them with `optParam` or
 * `ruleParam`, never `param`, until the card is in every model.
 */
export const RULE_IDS = {
  /** spread: coef (share multiplier), quality_step (extra per quality step above 1). */
  jobsTravelHome: "S1",
  /** spread: coef. */
  pricesUpTheLine: "S2",
  /** spread: max_per_year (percentage points of young adults that can move on one link a year), pull_per_year (per point of gap). */
  youngFollowWork: "S3",
  /** spread: steps (flood steps cut downstream), storm_weaken (severity cut per project upstream). */
  waterRunsDownhill: "S4",
  /** linear: share (of a build's lift felt in each other council of its map group; 0 on boards without, Luke's note 14). */
  regionShare: "S5",
  /** linear: base_per_year, growth_per_year (for each per_work_points of Work and pay gained), per_work_points, carry_max. */
  coins: "B1",
  /** stock: care_bill_per_year, from_year, hubs_needed. */
  careBill: "B2",
  /** stock: memory_per_year (0 to 1, the share of a mood kept over a year), compare_years, pull. */
  moods: "P1",
  /** linear: start (backing in 2026), start_nudge. */
  backingStart: "P2",
  /** threshold: years (passed over after), loss_per_year (backing lost a year). */
  passedOver: "P3",
  /** threshold: backs_at, win_share, strong_share, strong_groups_missing (map groups, map-groups.ts). */
  election: "P4",
  /** linear: base_weight (the Everyone group, a game rule). */
  everyone: "P5",
  /** linear: fairness_share (part of each score from the lowest councils), lowest_share (of the board, score.ts `lowestCount`), future_years. */
  score: "G1",
  /** threshold: min, max (outside event severity points per game), first_year, warn_years. */
  severity: "E1",
  /** Phase 2 (16.3.2), package 8: grow_alone_per_year, grow_joined_per_year, max_factor. */
  roots: "R1",
  /** Phase 2 (16.3.3), package 8: rise_at, slip_at, settle_band, pull_points, roots_bonus, backing_per_year, coins_per_year. */
  momentum: "R2",
  /** Phase 2 (16.4), package 8: discount, joined_years. */
  freshStart: "R3",
  /** Phase 2 (16.3.2), package 8: the need factor from the real 2026 seed. */
  need: "R4",
  /** Phase 2 (16.4), package 9: after an event of severity 2 or more, builds there take half the time for `years`. */
  rebuild: "E2",
  /** Phase 2 (16.4), package 9: a lost election is a deal (deal_years, deal_discount, kept_here, kept_near, broken_here, broken_years). Replaces B3. */
  hungTerm: "P6",
  /** Playtest 10 (must-fix 4): points, years (backing for a new project that lifts what a council asks for, fading), asked_count. */
  answered: "P7",
  /** Luke's note 5: the years press on (pressure.ts): from_year, calm, weather_per_year, economy_per_year, prices_per_year, age_per_year, exposed_floor, held_projects, held_share. */
  pressure: "E3",
} as const;

/** The phase 2 cards: optional until they are in every model. Every other id in RULE_IDS must exist. */
export const OPTIONAL_RULE_IDS: readonly RuleId[] = [
  RULE_IDS.roots, RULE_IDS.momentum, RULE_IDS.freshStart, RULE_IDS.need, RULE_IDS.rebuild, RULE_IDS.hungTerm, RULE_IDS.answered,
  RULE_IDS.pressure,
];

/** Rule ids every board model must carry. */
export const REQUIRED_RULE_IDS: readonly RuleId[] = Object.values(RULE_IDS).filter((id) => !OPTIONAL_RULE_IDS.includes(id));
