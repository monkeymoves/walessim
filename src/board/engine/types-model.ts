/**
 * The board model, part 1: ids, text, councils, indicators, bands and links (rule cards are in
 * types-rules.ts). Frozen by package 0 (docs/design/v2-board.md section 14.1). Import these
 * through `./types` (engine) or `./api` (UI), never this file directly.
 *
 * Conventions:
 * - Plain data only, so the whole model and every state are JSON.
 * - Every player string is a `Text`; machine Welsh carries `cy_review: true`.
 * - Measures are scores 0 to 10, higher is better. Shares are percentages (0 to 100).
 * - Time runs in steps of `game.years_per_step` (a quarter of a year). Step 0 is May 2026 and
 *   the game ends on arriving at step `game.steps` (May 2050). Only time.ts turns years into steps.
 * - Rates are per year (`*_per_year`), durations are in years (`*_years`): never per turn.
 * - Rule numbers that change balance are rule card params (`BoardRule.params`), never code.
 */

/** A bilingual string. `cy_review: true` marks a Welsh draft awaiting a fluent reviewer. */
export interface Text {
  en: string;
  cy: string;
  cy_review?: boolean;
}

export type Lang = "en" | "cy";

/** ONS code of one of the 22 councils, e.g. "W06000015" (Cardiff). */
export type CouncilCode = string;
/** An off-board place at the edge of the map: "stub:" plus a slug, e.g. "stub:powys". */
export type StubId = string;
/** Either end of a link: a council in play or a stub. */
export type NodeId = CouncilCode | StubId;
/** Id of a column in model/data/la-indicators.json, e.g. "employment". */
export type IndicatorId = string;
/** Id of a source in model/sources.yaml. */
export type SourceId = string;
/** Rule card id: "S1" to "S4" spread, "B" budget, "P" people, "G" score, "E" events, "R" growth, "need:" requires cards. */
export type RuleId = string;
export type LinkId = string;
export type ProjectId = string;
export type BranchId = string;
export type PairId = string;
export type LawId = string;
export type GroupId = string;
export type EventId = string;
export type FutureId = string;
export type StartId = string;
export type EndingId = string;
export type LetterId = string;
export type PlaceId = string;

/** The six council measures. Player names in model/i18n board.json `measure.*`. */
export type MeasureId = "work" | "homes" | "health" | "nature" | "welsh" | "climate";
/** Display order: Work and pay, Homes and community, Health, Nature and floods, Welsh and culture, Climate. */
export const MEASURE_IDS: readonly MeasureId[] = ["work", "homes", "health", "nature", "welsh", "climate"];

/** Three real kinds of link (section 4.2). Housing pressure rides commute links in reverse. */
export type LinkKind = "commute" | "rail" | "river";
export const LINK_KINDS: readonly LinkKind[] = ["commute", "rail", "river"];

/** The three council risks, each a step (section 4.1). */
export type RiskKind = "flood" | "tip" | "employer";
export const RISK_KINDS: readonly RiskKind[] = ["flood", "tip", "employer"];
/** Seeds are 1 to 3. 0 means the risk has been dealt with (for example every tip made safe). */
export type RiskStep = 0 | 1 | 2 | 3;

export type Level = 1 | 2 | 3;
export type Tier = 1 | 2 | 3;
/** Link quality: 1 as now, 2 frequent, 3 fast and frequent (rail links only). */
export type LinkQuality = 1 | 2 | 3;

/** A place visit grade, as v1. Player sees badly, OK, well, very well. */
export type Grade = "poorly" | "adequately" | "well" | "very_well";
export const GRADES: readonly Grade[] = ["poorly", "adequately", "well", "very_well"];

/**
 * The honesty label on every figure (section 10). `illustrative` is for fixture and placeholder
 * values only and must never reach a real build's player screens without the word "illustrative".
 */
export type Honesty = "real" | "game_estimate" | "game_rule" | "illustrative";

export type Confidence = "high" | "medium" | "low";
export type EvidenceGrade = "assessed" | "published" | "expert" | "placeholder";

/** Council flags, as v1 `model/authorities.yaml`: the one list the shape check and the build read. */
export const COUNCIL_FLAGS = ["coal_valley", "valley", "city", "coast", "port", "rural", "heartland", "slate", "off_gas"] as const;
export type CouncilFlag = (typeof COUNCIL_FLAGS)[number];

/** What a council has that a project can need (derived at build from flags and links). */
export type CouncilFeature = "rail" | "river" | "coal_tips" | "coast" | "city" | "port" | "valley";

// ---------------------------------------------------------------------------
// Sources, indicators, measures, bands

/** One source, copied at build from model/sources.yaml for the ids the board uses. */
export interface BoardSource {
  id: SourceId;
  title: string | Text;
  publisher?: string;
  url?: string;
  licence?: string;
  year?: string | number;
  note?: string | Text;
}

/** One real indicator used to seed a measure or a quantity. */
export interface IndicatorDef {
  id: IndicatorId;
  name: Text;
  unit: Text;
  /** The period of the figure, as in la-indicators.json, e.g. "2025" or "Jul 2025 to Jun 2026". */
  year: string;
  source: SourceId;
  /** null for indicators with no direction (population). */
  higher_is_better: boolean | null;
}

/** model/board/measures.yaml: what seeds each measure. */
export interface MeasureDef {
  id: MeasureId;
  name: Text;
  /** One plain line for the council panel tooltip. */
  note: Text;
  /** Indicators whose 0 to 10 scores are averaged (plain mean) to seed the 2026 score. */
  indicators: IndicatorId[];
}

/**
 * A reference band: score = 10 * (value - floor) / (goal - floor), clamped 0 to 10.
 * `origin: "v1"` copies model/bands.yaml. `origin: "board"` is the board rule: lowest and highest
 * of the 22 councils pushed out by a tenth, player label "compared with the rest of Wales".
 */
export interface BoardBand {
  floor: number;
  goal: number;
  higher_is_better: boolean;
  origin: "v1" | "board";
  source: SourceId;
}

// ---------------------------------------------------------------------------
// Councils, stubs, links

export interface CouncilDef {
  code: CouncilCode;
  name: Text;
  flags: CouncilFlag[];
  features: CouncilFeature[];
  /** One or two towns for letters and evidence lines. */
  towns: Text[];
  /** Real 2026 era values by indicator id (all of MeasureDef.indicators plus pop, young_adults, age65). */
  real: Record<IndicatorId, number>;
  /** Centre in the km frame of CLAUDE.md, for labels and pulses. */
  centre: [number, number];
}

/** A place off the board (another council, Bristol, England) shown as a stub at the map edge. */
export interface StubDef {
  id: StubId;
  name: Text;
  centre: [number, number];
}

/**
 * One link. Direction matters:
 * - commute: `from` is where workers live, `to` is where they work; `share` is the real share of
 *   `from`'s resident workers who work in `to` (0 to 1), or a fallback `strength` step.
 * - rail: `from` and `to` are neighbours along `line`, in line order; quality is undirected.
 * - river: `from` is upstream of `to` on `river`.
 */
export interface LinkDef {
  id: LinkId;
  kind: LinkKind;
  from: NodeId;
  to: NodeId;
  share?: number;
  /** Commute fallback (section 4.2): 1 to 3 from jobs_density, a game estimate. */
  strength?: 1 | 2 | 3;
  /** Rail line or river name. */
  name?: Text;
  /** Rail only: quality in 2026 (default 1). */
  quality?: LinkQuality;
  /** True when one end is a stub: fixed outside flow, cannot be built on. */
  outside?: boolean;
  honesty: Honesty;
  sources: SourceId[];
  /** True until the data agent has checked the row against its source. */
  to_check?: boolean;
}
