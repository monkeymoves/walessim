# How to edit the board game

The board (`#/bwrdd`) is data first. Almost every change is a YAML or JSON edit under `model/`;
code changes only when a new *kind* of rule, condition or effect is needed. Words follow
`GLOSSARY.md`. The rules in `CLAUDE.md` hold for every edit: every figure traces to
`model/sources.yaml` (or `model/sources-extra.yaml`), every player string has English and Welsh
(Welsh drafts marked `cy_review: true`), costs are pips, and no em or en dash anywhere.

**Check every edit with:** `npm run board:build -- --strict` (fails on a shape or cross-reference
error), then `npm test`. A change to sizes, costs or triggers also needs the bot table:
`npx tsx scripts/board-balance.ts --board <id> --quick` (about 1 minute on the South East, 5 on
All Wales; it rewrites that board's section of `docs/design/board-balance-log.md`, or add
`--no-write`). A change to a screen also needs `npm run typecheck` and `npm run e2e`.

Shared content lives in `model/board/*.yaml`; a board's own content in
`model/board/boards/<id>/` overrides it by id, never copies it (ADR 0009).

Every field of each kind of entry, and which are optional, is in `src/board/model/shapes.ts`; the
build names any field that is missing.

## Add a board

1. Create `model/board/boards/<id>/board.yaml`: `name`, `councils` (codes from
   `model/authorities.yaml`, in display order), `areas` (at least `core` and `edge`, as lists of
   council flags or council codes: a board with no city names its core councils outright),
   `map_groups`, `stubs`, optional `about`, `stops`, `rules`, `offered: false` and `uses` (ids of
   projects and events in `model/board/optional.yaml` the board takes, as if its own).
2. Create `branch.yaml` (the board's first branch, and any projects of its own) and `starts.yaml`.
   Optional: `events.yaml` (new events, or a shared one replaced by id) and `words.yaml` (the
   board's own names for shared entries).
3. Add `<id>` to `boards:` in `model/board/game.yaml` (the first is the default board).

ADR 0009, "Adding a board", has every field. Check: the build, `npm test`, the bot table.

## Add a place (a visit)

Create `model/board/places/<id>.yaml` with `id` (the file name), `council`, `template` (`T1` and
`T2` grade against a v1 place board named by `v1_place`; `T3` is "one hard choice" with two or
three `options`, each with its effects, grades and `default_grade`), `name`, `prompt`, `why_hard`,
`offered_by` (projects and events that open the visit), `sources` and `confidence`
(`high`, `medium` or `low`). Optional: `scales` (a project; the place is left off a board where
that project is another board's own). Copy `machynlleth.yaml` for a T3 place. Any board with that council offers it; no other file
changes. Sourced fact
lines for the visit screen go in `model/i18n/{en,cy}/boardend.json` as `<id>.history`,
`<id>.welsh`, `<id>.wimd`, `<id>.flood` or `<id>.work` (each optional). Check: the build and
`npm test` (`src/board/engine/places.test.ts`, `places-visits.test.ts`).

## Add a project

Add an entry to `model/board/projects.yaml` (shared), to `model/board/optional.yaml` (some
boards take it, by `uses` in their board.yaml) or to `projects:` in a board's `branch.yaml`: `id`, `branch`, `tier`, `site`, `cost` (pips), `build_years`, `name`, `what`,
`example`, `needs`, `effects`, `level_factor` (three numbers, one per level), `tags`, `sources`,
`keystone` (`false`, or `true` on a tier 3 keystone) and optionally `catch`. A `catch` that names a
cost to a measure should also be an effect with negative `points` (Luke's note 11: the catch
happens), with a source for its direction. Tier gates are in
`model/board/tree.yaml`. Optional: a pair in `model/board/pairs.yaml`, and the
project in other entries' `prepared_by` (events) or `offered_by` (places). Check: the build,
`npm test` (`src/board/content/`), the bot table on every board that has it.

## Add an event

Add an entry to `model/board/events.yaml` (shared), `model/board/optional.yaml` (some boards
take it, by `uses` in their board.yaml) or a board's `events.yaml`: `id`, `name`,
`origin` (`outside` events read the future's tracks in their `trigger`, `grown` events a board
condition), `good`, `severity`, `target`, `warning` and `landed` (the words before and after),
`effects`, `size`, `responses` (with costs in pips), `prepared_by` (an outside event names two
tier 1 projects) and `sources`. Copy a neighbour in the same file for the shape. Add its name as a noun, `event.<id>`, to `model/i18n/en/board.json` and
`model/i18n/cy/board.json`. Check: the build, `npm test` (`event-words.test.ts`,
`events-variety.test.ts`), the bot table.

## Add an ending

Add an entry to `model/board/endings.yaml`: `priority` (lower is checked first), `name`,
`summary`, `route`, `when` (conditions; name areas, never one board's flags), three `evidence`
lines and `not_built`. Add at least three letters for it to `model/board/letters.yaml` (one for
"life", one for "left", one for either), so every game has two to choose from. A board renames an
ending in its own `words.yaml`. Check: the build, `npm test` (`src/board/endings-truth/` plays
bot games on both boards and fails on any end screen that contradicts the board), the bot table
("Many endings are real").

A story chapter is the same shape in `model/board/story.yaml` (`chapters:`), with the same check.

## Add or change a word

- A sentence on a board screen: `model/i18n/{en,cy}/boardui.json` (play), `boardclock.json` (the
  clock and its cards) or `boardend.json` (the end and the visits). The screen reads it with
  `t("boardui.<key>")`.
- A sentence the engine says (a Why? line, a stop, a mood, a forecast): `model/i18n/{en,cy}/board.json`,
  emitted as the full key `board.<key>`.
- Content text (a project's name, an event's answer) is a `{ en, cy, cy_review: true }` field in
  the YAML itself; a board's own wording goes in its `words.yaml`.

Write the Welsh too, flagged for review, with the same `{slots}`. Delete a key when nothing says it
any more: `src/board/content/words.test.ts` fails on a `board.json` key the game never says.
Check: `npm test` (`src/board/ui/copy.test.ts`, `cymraeg.test.ts`, `words.test.ts`).

## Add or change a law

Add an entry to `model/board/laws.yaml`: `id`, `name`, `what`, `catch`, `effects` (what it does to
the measures, read out on the laws sheet by `src/board/ui/lawDoes.ts`) and `backing` (where it
costs support). A law must pay as well as cost (Luke's note 10, ADR 0018): the bot table's "Laws
pay" row fails if the average law adds less than 0.5 to the result or one costs more than 0.5.
Say the gain in `what` and the cost in `catch`. An effect kind the sheet has no words for fails
`src/board/ui/lawDoes.test.ts`; add its words to `boardui.laws.does.*`.

## Make a board play by region

A board with map groups (`map_groups` and `areas` in its board.yaml) can set three rule params in
its `rules:`, all 0 by default (ADR 0019, 0020; All Wales sets all three):

- S5 `share` (All Wales 0.2): a build's lift is felt at that share across the rest of its part of
  Wales. A bigger share means each build does more, so lower the board's B1 coins to match.
- G1 `lowest_groups` (All Wales 2): the fair share of the scores counts that many parts furthest
  behind instead of the lowest councils.
- P4 `win_groups` (All Wales 3): a win needs that many parts backing you, each by its people.

Change one, run the bot table: the three are tied.

## Change a rule's numbers

Rule cards are in `model/board/rules/*.yaml` (each param has a `default`, and some are dials the
rule book may change). Change the number, never the code, then run the bot table on both boards
and record why in `docs/design/board-balance-log.md`.

## Where the code is

`src/board/engine/` is the pure simulation (no DOM, seeded randomness only), `src/board/model/`
checks a compiled model's shape, `scripts/board/` assembles it from `model/board/`,
`src/board/ui/` draws it. A cross-package request goes in `src/board/NEEDS.md`.
