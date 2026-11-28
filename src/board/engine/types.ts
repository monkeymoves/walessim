/**
 * Every shared type of the board (docs/design/v2-board.md sections 4 to 8, 11 and 16), owned by
 * package 7 (the contract and the clock, ADR 0007). Engine modules import from here; the UI imports
 * the same names from `./api`.
 *
 * Split by subject to keep files small:
 * - types-model.ts: ids, text, councils, links, bands
 * - types-rules.ts: rule cards and the rule ids the engine reads by name
 * - types-content.ts: conditions, effects, projects, tree, pairs, laws, groups
 * - types-places.ts: place visits
 * - types-story.ts: events, futures, starts, endings, letters, chapters, `BoardModel`
 * - types-state.ts: `BoardState`, actions and the log, pending choices, elections, rule overrides
 * - types-records.ts: explanation records (Why?) and yearly frames
 * - types-views.ts: what the API returns (options, previews, reports, Why?, forecasts, views, the ending)
 * - types-clock.ts: the calendar, seasons, stops, step and term reports, the time line, momentum, deals and the story
 * - types-board.ts: boards, areas and map groups (v3, ADR 0009)
 */
export * from "./types-model";
export * from "./types-rules";
export * from "./types-content";
export * from "./types-places";
export * from "./types-story";
export * from "./types-state";
export * from "./types-records";
export * from "./types-views";
export * from "./types-clock";
export * from "./types-board";
