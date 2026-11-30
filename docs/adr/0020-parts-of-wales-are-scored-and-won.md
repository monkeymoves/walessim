# 0020: Parts of Wales are scored and won

*30 November 2026. Accepted. Follows ADR 0019 ("the share stays small until a design pass on how a part of Wales is scored and won"); Luke chose "Design the regions".*

**Context.** On All Wales a build's lift was shared across its part of Wales (rule S5) only at 0.1, because any bigger share let "South East first" match skilled play: the South East holds 49 in 100 of the people, and the result weighed people. The result's fair two fifths counted the lowest 7 of 22 councils, wherever they sat, and an election counted only people, so the South East plus one council won it. Nothing on the board treated a part of Wales as something you score or win, though the player reads five parts, not 22 councils.

**Decision.** Three rule params, all data, set in the All Wales board.yaml; every other board keeps 0 and plays as before.

- **Scored by part (G1 `lowest_groups: 2`).** The fair share of both scores counts the two parts of Wales furthest behind, equally, each by its people (`score.ts` `fairWeights`, one home for the score, the bots and the screens). Two, not one: with one, the fair share flips whole from part to part, and Mid (7 in 100 people, two councils) alone would carry two fifths of the result. In 2026 the South East is lowest (its valleys), then the North East.
- **Won by part (P4 `win_groups: 3`).** A part backs you when councils holding more than half its people do (it was "most of its councils"). A win needs more than half the people and 3 of the 5 parts; a strong win still needs two thirds and 4 of 5. `people.ts` `resultFor` is the one home of the count; the election targets, the laws preview and the end record all call it.
- **A build serves its part (S5 `share: 0.2`, was 0.1).** B1 opens at 8 coins, not 12.
- **On screen.** Each part's chip says "Backs you: 7 of 10" or "Not with you: 3 of 10" and tags the two parts the result counts as "Furthest behind". The start sheet, the election card and the end record say a win needs 3 of the 5 parts. With no branch started, the Next line names a council in a part furthest behind. A lost election with more than half the people says it was lost on parts.

**Measured** (All Wales, 12 to 16 game medians and the quick bot table, docs/design/board-balance-log.md):

- Elections by part do what the people count could not: "South East first" wins about 1 election in 5 (3 in 5 before), Skilled about 4 in 5.
- A flat share of 0.3 sent Skilled to +21 and the valleys branch to +22. A share spread thinner in a big part (by people) fixed the valleys branch but let "South East first" get within 3 points of Skilled, so it was dropped. 0.2 is the middle.
- The valleys branch (Joined-up Wales) led the other branches by about 9. Its builds sat in the South East no more than other branches' did; two of its builds were simply rich. Buses that meet the trains gave 0.71 points a coin, about twice the other first tier builds, and the station quarter carried the rest. Both were trimmed in the shared projects.yaml (buses to the repairs team's size, the station quarter by about a tenth), since the branch led every board by 3 to 9. It now leads by 2.6 on All Wales and by 6 or less on every board.
- The skilled bot plans for the result, not elections, so it loses more of them under "3 of 5 parts" than a player who follows the Next line would. Playtest with people before tuning further.

**Consequences.** A part of Wales is now a thing you lose and win, in the score and at the count. The share, the coins and `lowest_groups` are tied: change one, rerun the bot table. A board with parts that leaves these params at 0 plays as the regional boards do.
