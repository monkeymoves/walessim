# 0010: Board sizes, the dials and the stop budget

*28 November 2026. Accepted. Package 16 of v3 (`docs/design/v3-wales.md` sections 2 and 4). Builds on ADR 0009.*

**Context.** All Wales has 22 councils and five map groups; the South East has 10 and none. Some rules were sized to the South East (`lowest_count: 3`), "won well" needs groups only on a big board, the clock must not stop more often because there are more councils, and Luke asked for the rule book's dials on the board, for every board at once.

**Decision.**

- **Board sizes are shares of the board, in the shared rules.** G1 and R3 say `lowest_share` (0.3: 3 of 10, 7 of 22) and `areas.ts boardCount` turns it into councils. One rule card, one note ("the lowest three in ten councils") and one dial serve every board. We did not put a count in each `board.yaml`: it would be a second home for a rule size and could not be a dial.
- **A strong win by groups is a rule param, read only where groups exist.** P4 `strong_groups_missing` (1): a strong win needs `strong_share` of the people and most councils in every map group but one. A board without map groups is unchanged, so the South East's real 49 in 100 still counts as it did.
- **The dials travel with the game.** `newBoard(model, n, start, rules)` keeps `cleanRules` of them in `BoardState.rules` (adjustable params only, held to their ranges, absent when none differ), every engine call plays `withRules(model, state.rules)`, and a run code carries them as an optional ninth part, so a shared code replays the same rules and older codes still open. Bots and the balance script never pass rules.
- **The stop budget is data and keeps no state.** `game.stops.warning` may say `lines_max` (warnings new in one step come on one stop, a line each with its map group) and `per_year` (later warning stops that year carry `ticker`). Earlier warnings this year are found from the step each was warned (`events.ts warnedAt`), so the state and the South East's byte-for-byte games are unchanged. Which other stops pause by default stays the board's `stops` on and off.
- **A keystone condition may name a branch.** `{ kind: keystone, branch: first }` is the board's own first branch's keystone (`endKeystone` in types-story.ts, beside the type, so the model check reads it too).

**Consequences.** The South East's bot table does not move (quick and full runs diffed against the table before the change). A new board gets the right sizes, the group rule and the dials with no work; it opts into the stop budget in its `board.yaml`. A rule size that must differ by board in a way a share cannot say would need a new ADR.
