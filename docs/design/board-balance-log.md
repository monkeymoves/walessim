# Board balance log

One section per board, each written by `npx tsx scripts/board-balance.ts --board <id>`; a run rewrites only its own board's section.
Every size in the game is a game rule; these are measures of the bots, not of Wales.

## All Wales (`wales`)

Model: public/board-model.wales.json (hash ae1efc36fa37), 22 councils. 200 game numbers, every start in turn, futures drawn from the game number. 5000 random search runs, 20 games for the idle, compounding and law measures, 60 each for Skilled at random sites, for Spreader and for the lever measure, and for each group bot. Took 2371 seconds.

### Pass marks: 26 of 42 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events off: largest change from 2026 | 0.42 | <= 0.5 | pass |
| The drift is mild | Autopilot median, points below 2026 | 0.1 | 2 to 5 | FAIL |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 14.1 | >= 0.95; >= 15 | FAIL |
| Thought beats reaction | Skilled beats Reactive, same game | 1.00 | >= 0.85 | pass |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 1.00 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 2.7; -0.1 | >= 3; -1 to 1 | FAIL |
| Strategies end far apart | highest bot median less lowest (branch-landscape v autopilot) | 15.3 | >= 18 | FAIL |
| Good strategies stay close | best branch median less second (branch-landscape) | 1.1 | <= 6 | pass |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.73 | >= 0.80; >= 0.60 | pass |
| You cannot have it all | 5000 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.52 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 5.3 | >= 6 | FAIL |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 0.5 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 2.2 | >= 8 | FAIL |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 3.24 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 4.62 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.56 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 2.38 | >= 3 | FAIL |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 9.0; 0.31 | >= 6; <= 0.5 | pass |
| Careless loses | Random loses at least one election: share of runs | 1.00 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 0.69 | >= 0.80 | FAIL |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (2308) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 0.93 | >= 0.80 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.42) | 0.98 | >= 0.5 | pass |
| A lost election is not the end | runs with a loss (801): next won; median result, no loss less loss | 0.75; 0.8 | >= 0.70; <= 6 | pass |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 10.0; 0.70 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 2.92; 0.97 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 8.8; 0.98 | >= 10; > 0.5 | FAIL |
| Many endings are real | endings in a tenth of some bot's runs | 7 (city-bedrooms, gamble, comeback, joined-up-valleys, workshop, green-valleys, warm-country) | >= 8 of 12 | FAIL |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.33 (green-valleys) | <= 0.40 | pass |
| Stories differ | 1000 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 514; 0.17; 16 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (skilled) | 9.3 | <= 12 and < 14.1 | pass |
| Each branch has its day | branches top in some start and future | 1 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 32 | <= 40 | pass |
| South East first does not win | Skilled median less South East first; its runs with a strong win; in Two countries or City and bedrooms | 2.2; 0.95; 0.97 | >= 10; 0; > 0.5 | FAIL |
| Every group has a lever | a rescue in each group to 2038: its lowest 2026 council up 1.5 or more by 2050, share of runs, weakest group (North East) | 0.72 (North West 1.00, North East 0.72, Mid 1.00, South West 1.00, South East 1.00) | >= 0.8 in every group | FAIL |
| Trouble is shared | map groups holding the lowest council in 2050, across branch bots | 3 of 5 | >= 4 | FAIL |
| The bots are fast enough | full run, seconds | 2371 | < 1800 | FAIL |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 47.7 | 47.2 to 48.1 | 0.00 | city-bedrooms 141, comeback 59 |
| random | 49.8 | 49.0 to 51.1 | 0.00 | comeback 158, gamble 28, city-bedrooms 13, patchwork 1 |
| reactive | 55.8 | 54.9 to 56.9 | 0.00 | comeback 200 |
| branch-valleys | 57.6 | 56.1 to 58.9 | 1.00 | joined-up-valleys 153, comeback 44, city-bedrooms 3 |
| branch-made_here | 62.0 | 61.5 to 62.3 | 1.00 | workshop 200 |
| branch-landscape | 63.0 | 62.6 to 63.5 | 1.00 | green-valleys 200 |
| branch-homes | 58.3 | 56.1 to 61.9 | 1.00 | warm-country 200 |
| cardiff-first | 53.1 | 52.4 to 53.6 | 0.00 | city-bedrooms 197, comeback 3 |
| skilled | 61.9 | 58.0 to 67.2 | 1.73 | green-valleys 126, warm-country 46, workshop 27, long-game 1 |
| sleeper | 57.7 | 53.2 to 59.5 | 0.31 | comeback 139, green-valleys 32, warm-country 28, long-game 1 |
| rescue | 59.9 | 56.3 to 63.3 | 1.20 | green-valleys 120, warm-country 67, long-game 7, comeback 5, workshop 1 |
| scatter | 56.6 | 51.3 to 57.7 | 0.33 | comeback 134, workshop 50, warm-country 16 |
| spender | 54.0 | 53.3 to 54.6 | 0.00 | comeback 200 |
| group-first | 59.7 | 59.3 to 60.1 | 0.00 | city-bedrooms 58, comeback 2 |
| rescue-north_west | 59.7 | 53.5 to 62.3 | 1.77 | green-valleys 42, warm-country 14, long-game 4 |
| rescue-north_east | 60.0 | 55.2 to 61.2 | 1.02 | warm-country 59, long-game 1 |
| rescue-mid | 57.4 | 52.8 to 58.4 | 1.17 | warm-country 48, long-game 10, workshop 2 |
| rescue-south_west | 60.5 | 55.5 to 61.9 | 1.23 | warm-country 45, long-game 9, green-valleys 6 |
| rescue-south_east | 59.7 | 56.6 to 63.0 | 1.20 | green-valleys 32, warm-country 23, long-game 3, comeback 2 |

## South East Wales (`southeast`)

Model: public/board-model.southeast.json (hash 966faec483d5), 10 councils. 20 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure. Took 107 seconds.

### Pass marks: 35 of 39 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events off: largest change from 2026 | 0.46 | <= 0.5 | pass |
| The drift is mild | Autopilot median, points below 2026 | -0.4 | 2 to 5 | FAIL |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 25.5 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 0.95 | >= 0.85 | pass |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 1.00 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 3.3; -0.2 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (skilled v autopilot) | 26.4 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-landscape) | 1.4 | <= 6 | pass |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 1.00 | >= 0.80; >= 0.60 | pass |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.53 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 23.2 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 0.7 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 12.1 | >= 8 | pass |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 2.66 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 4.83 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.60 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 5.30 | >= 3 | pass |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 10.0; 0.68 | >= 3; <= 0.5 | FAIL |
| Careless loses | Random loses at least one election: share of runs | 0.85 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 1.00 | >= 0.80 | pass |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (146) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 0.95 | >= 0.80 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.41) | 0.64 | >= 0.5 | pass |
| A lost election is not the end | runs with a loss (32): next won; median result, no loss less loss | 1.00; 1.0 | >= 0.70; <= 6 | pass |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 16.5; 0.63 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 4.88; 1.00 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 18.1; 1.00 | >= 10; > 0.5 | pass |
| Many endings are real | endings in a tenth of some bot's runs | 10 (comeback, joined-up-valleys, workshop, green-valleys, warm-country, city-bedrooms, gamble, holding-line, long-game, patchwork) | >= 8 of 12 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.34 (green-valleys) | <= 0.40 | pass |
| Stories differ | 100 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 93; 0.17; 17 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (skilled) | 9.1 | <= 12 and < 25.5 | pass |
| Each branch has its day | branches top in some start and future | 3 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 34 | <= 40 | pass |
| The bots are fast enough | quick run, seconds | 107 | < 180 | pass |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 45.7 | 44.7 to 46.8 | 0.00 | comeback 19, city-bedrooms 1 |
| random | 55.0 | 53.1 to 58.2 | 0.00 | comeback 14, city-bedrooms 3, patchwork 2, gamble 1 |
| reactive | 66.4 | 65.3 to 69.0 | 0.00 | patchwork 11, comeback 8, holding-line 1 |
| branch-valleys | 64.3 | 62.4 to 65.5 | 1.00 | joined-up-valleys 20 |
| branch-made_here | 59.2 | 58.6 to 59.8 | 1.00 | workshop 20 |
| branch-landscape | 65.7 | 65.1 to 66.5 | 1.00 | green-valleys 20 |
| branch-homes | 63.6 | 61.3 to 65.5 | 1.00 | warm-country 20 |
| cardiff-first | 54.0 | 53.5 to 54.5 | 0.00 | city-bedrooms 20 |
| skilled | 72.1 | 67.3 to 76.4 | 2.00 | green-valleys 14, workshop 6 |
| sleeper | 62.2 | 56.2 to 64.4 | 1.05 | green-valleys 10, joined-up-valleys 5, workshop 4, comeback 1 |
| rescue | 63.7 | 61.7 to 65.7 | 1.40 | warm-country 11, long-game 3, green-valleys 3, workshop 3 |
| scatter | 48.9 | 47.8 to 49.3 | 0.00 | comeback 16, gamble 4 |
| spender | 63.0 | 58.7 to 64.4 | 0.00 | comeback 11, patchwork 5, holding-line 4 |

## Balance passes (`passes`)

Written by hand, not by the script: what each balance pass changed and why. The id in the heading keeps this section when a board's table is rewritten.

### All Wales, first pass (28 November 2026)

Owned: numbers in model/board/ only, with the South East's table not to move. Every rule param is shared by both boards, so the only numbers that could move All Wales alone were in its own folder (model/board/boards/wales/): its projects, events and starts.

**Changed: Fast buses on the trunk road lift the link only** (boards/wales/branch.yaml). They had Work and Climate points at both ends of about fifty commuting pairs. Skilled picks the two branches whose starters lift most, summed over every site, so this one project made Joined-up Wales its first branch on every start (77.8 against 57.8 for Good homes, the next). Joined-up Wales is the weakest branch on 22 councils (its bot 57.5), so Skilled scored below three branch bots. Now the bus raises the link's quality, which carries jobs home along it (rule S1) and opens Work moves out. Skilled now holds Good homes with Living landscape or Made here, as on the South East, and gains 5.5 (56.7 to 62.2 quick).

**Tried and taken out: the honest regional park.** The shared park lands on the whole area `edge`: six valleys on the South East, fifteen councils on All Wales, so a park in Powys lifts Anglesey (src/board/NEEDS.md, A2 join). A park replaced by id in boards/wales/branch.yaml, landing where it stands and on the edge councils linked to it, built and played, but the build then left the shared pair Old tips become green hills off the South East (it read the park as another board's project), so it came out. NEEDS "A shared project replaced by id" asks for the build fix and holds the park entry.

**Variants measured** (12 game numbers each, the compiled model changed in memory):

| Variant | Marks met | Skilled | Notes |
|---|---|---|---|
| Trunk buses removed | 27 of 42 | 62.1 | the focus effect alone; link only measured the same |
| Trunk buses link only, honest park | 26 of 42 | 58.2 | North East lever 0.75 to 0.08 |
| That, plus each start nudging every map group half a point down | 25 of 42 | 58.5 | South East first wins well in 2 of 12, not 11; Skilled elections worse |
| That with coins: B1 base 6 a year, 12 at the start | 34 of 42 | 72.6 | every gap mark passes; a board cannot set this today |
| Coins and the nudges | 30 of 42 | 71.2 | depth beats spread and trouble shared fail |

**Why most marks still fail: coins.** All Wales plays 22 councils on the South East's coins. A build reaches about a twentieth of the people, not a tenth, so every gap the marks ask for comes out about half size: Skilled over Autopilot (14.3 quick, mark 15), things move early (2.7), strategies apart (15.3), together beats scattered (5.4), place matters (2.9), cities first (9.1), South East first (2.5), Skill still wins (0.70), the North East's lever (0.75) and endings (7). With half as many coins again, on All Wales only, all of these pass (table above). A board cannot set its own rule defaults yet, so this is a NEEDS entry for the build ("A board's own coins"), not a number this pass could change.

**Failing for other reasons:**

- The drift is mild (0.0), stories differ (16 of 24 chapters) and each branch has its day (1 of 4) fail on the South East too.
- South East first never wins well: every council starts backing you at 5, so the 2030 election is a strong win for anything that does no harm (NEEDS "Won well in 2030"). With the coins it also ends in The green hills, not Two countries, because the lowest councils of Wales are South East valleys: lifting the South East lifts them.
- Trouble is shared (3 of 5, the full run's figure is in the table above), people end up in different places (2.4, mark 3), and the bots are fast enough (458 s quick, mark 300: engine, NEEDS "All Wales bot games are slow").

**Tables.** The All Wales section above is the full run after this pass (200 game numbers). The quick run after it met 26 of 42, against 24 of 42 in the join's quick run. The South East section is a quick run after this pass on the same compiled model as the join's (hash a26dfe2b42a1): it matches the join's table row for row, apart from the time.

### Luke's notes 1 to 4, the join (29 November 2026)

Owned: no balance numbers. This round changed rules, not sizes, so this entry says how the marks moved.

**What changed that moves the bots.** Protection calls trouble off where it is working when due, instead of halving it (E1 `prepared_cut` is gone; ADR 0011). A warning called off everywhere counts as met ready for Holding the line. Each place is visited once a game, four a game at most, and offers stay open; the South East has a fourth place. A visit a build offers now stops the clock at the next step (it never did: the offer was made between steps), All Wales stops for visits too, and a new soft stop, `called_off`, says when something built called trouble off. Bots take a visit when the clock stops for one, so they now visit sooner and more often.

**South East, quick (20 game numbers).** 34 of 39 before this round, 35 of 39 now (the table above). Place matters now passes (7.7 to 12.1). Thought beats reaction failed after the visits part (0.80) and passes again (0.95). Each branch has its day went from 2 to 3 of 4. Skilled 68.9 to 72.1, Reactive 64.3 to 66.4, Autopilot 45.6 to 45.7. Holding the line, which dropped out of the tables when trouble was first called off, is back (Spender 4, Reactive 1) now that a fully called-off storm counts. The player can keep up: 34 pauses in a median Skilled game (mark 40), with the new stops.

**All Wales, quick (50 game numbers).** 26 of 42 before, 25 of 42 now; the full table above is from before this round. Trouble is shared now passes (3 to 4 of 5). Two marks now fail, both from bots visiting sooner: Skilled with two keystones 0.70 to 0.56 (mark 0.60), and a lost election won back next time 0.73 to 0.64 (mark 0.70). Skilled 62.2 to 61.9, Autopilot 47.8 (no change), pauses 32 to 33. The coins entries in NEEDS still explain most of the failing gaps.

**Left for the range round (Luke's note 5).** Both new failures on All Wales are within a few hundredths of their marks; the range round retunes every size anyway, so this round does not chase them.
