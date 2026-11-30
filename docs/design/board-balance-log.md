# Board balance log

One section per board, each written by `npx tsx scripts/board-balance.ts --board <id>`; a run rewrites only its own board's section.
Every size in the game is a game rule; these are measures of the bots, not of Wales.

## All Wales (`wales`)

Model: public/board-model.wales.json (hash 98e29b7957e5), 22 councils. 50 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure, and for each group bot. Took 632 seconds.

### Pass marks: 31 of 47 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events and the years' wear (E3) off: largest change from 2026 | 0.11 | <= 0.5 | pass |
| Doing nothing costs (note 5) | Autopilot median less 2026: all; hard future; kind future (hard wet-decades, kind quiet-years) | -6.8; -12.3; -2.4 | -8 to -4; -15 to -9; -3 to 3 | pass |
| Careless play holds about level (note 5) | random and scatter together: median less 2026, all; hard future (random +1.5; -2.4, scatter +2.4; -2.1) | +1.7; -2.3 | -3 to 3; -11 to -5 | FAIL |
| Good play gains (note 5) | Skilled and branch bots: median less 2026, lowest to highest | +9.1 (branch-landscape) to +19.9 (branch-valleys) | 8 to 15 | FAIL |
| The best is high and rare (note 5) | Skilled's top tenth in the kind future; share of Skilled runs at +20 or more | +26.0; 0.24 | >= +20; above 0 and <= 0.15 | FAIL |
| Hard and kind futures part the same play (note 5) | kind future less hard future, median over the bots above (narrowest to widest) | +8.8 (+1.7 branch-made_here to +12.7 skilled) | 8 to 12 | pass |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 24.4 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 0.72 | >= 0.85 | FAIL |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 0.82 | >= 0.85 | FAIL |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 3.2; -0.0 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (branch-valleys v autopilot) | 26.7 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-valleys) | 9.2 | <= 6 | FAIL |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.94 | >= 0.80; >= 0.60 | pass |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.75 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 15.0 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 2.1 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 8.3 | >= 8 | pass |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 3.42 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 4.28 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.69 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 2.78 | >= 3 | FAIL |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 18.0; 0.32 | >= 6; <= 0.5 | pass |
| Careless loses | Random loses at least one election: share of runs | 1.00 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 0.60 | >= 0.80 | FAIL |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (810) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 1.00 | >= 0.80 | pass |
| Laws pay | Skilled passes one law at its first chance: mean change to the 2050 result over the laws; weakest law (farms-paid-for-nature) | 1.05; 0.28 | >= 0.5; >= -0.5 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.20) | 0.47 | >= 0.3 | pass |
| A lost election is not the end | runs with a loss (128): next won; median result, no loss less loss | 0.57; 6.2 | >= 0.70; <= 6 | FAIL |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 11.7; 0.48 | >= 8; >= 0.5 | FAIL |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 3.83; 0.84 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 6.7; 0.82 | >= 10; > 0.5 | FAIL |
| Many endings are real | endings in a tenth of some bot's runs | 10 (city-bedrooms, gamble, comeback, bright-years, workshop, green-valleys, warm-country, long-game, lost-years, patchwork) | >= 8 of 14 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.30 (green-valleys) | <= 0.40 | pass |
| Stories differ | 250 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 217; 0.17; 19 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (skilled) | 16.6 | <= 12 and < 24.4 | FAIL |
| Each branch has its day | branches top in some start and future | 1 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 32 | <= 40 | pass |
| South East first does not win | Skilled median less South East first; its runs with a strong win; in Two countries or City and bedrooms | 6.2; 0.75; 0.00 | >= 10; 0; > 0.5 | FAIL |
| Every group has a lever | a rescue in each group to 2038: its lowest 2026 council up 1.5 or more by 2050, share of runs, weakest group (South East) | 0.80 (North West 1.00, North East 0.85, Mid 1.00, South West 0.95, South East 0.80) | >= 0.8 in every group | pass |
| Trouble is shared | map groups holding the lowest council in 2050, across branch bots | 4 of 5 | >= 4 | pass |
| The bots are fast enough | quick run, seconds | 632 | < 600 | FAIL |

### Range of results (Luke's note 5)

Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.

Futures: hard is wet-decades, kind is quiet-years (ranked by Autopilot's median in each).

| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |
|---|---|---|---|---|
| autopilot | -6.8 | -12.3 | -2.4 | +10.0 |
| random | +1.5 | -2.4 | +5.7 | +8.2 |
| reactive | +12.7 | +6.6 | +16.8 | +10.2 |
| branch-valleys | +19.9 | +16.3 | +21.3 | +5.0 |
| branch-made_here | +10.7 | +10.5 | +12.3 | +1.7 |
| branch-landscape | +9.1 | +7.6 | +13.1 | +5.5 |
| branch-homes | +9.6 | +3.5 | +13.6 | +10.1 |
| cardiff-first | +10.7 | +5.7 | +15.3 | +9.5 |
| skilled | +17.4 | +11.4 | +24.0 | +12.7 |
| sleeper | +4.9 | -2.1 | +8.9 | +11.0 |
| rescue | +11.3 | +6.6 | +17.2 | +10.6 |
| scatter | +2.4 | -2.1 | +7.3 | +9.4 |
| spender | +10.4 | +5.6 | +15.2 | +9.6 |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 43.6 | 37.8 to 47.7 | 0.00 | city-bedrooms 35, lost-years 15 |
| random | 51.8 | 47.8 to 55.9 | 0.00 | comeback 31, city-bedrooms 9, gamble 6, patchwork 4 |
| reactive | 63.1 | 56.4 to 67.1 | 0.00 | comeback 34, patchwork 16 |
| branch-valleys | 70.3 | 66.4 to 72.7 | 1.00 | city-bedrooms 26, bright-years 22, comeback 1, joined-up-valleys 1 |
| branch-made_here | 61.1 | 60.6 to 62.6 | 1.00 | workshop 50 |
| branch-landscape | 59.5 | 57.7 to 63.3 | 1.00 | green-valleys 50 |
| branch-homes | 60.0 | 53.6 to 64.3 | 1.00 | warm-country 50 |
| cardiff-first | 61.0 | 56.1 to 65.5 | 0.00 | city-bedrooms 41, comeback 9 |
| skilled | 67.8 | 57.5 to 74.1 | 1.94 | green-valleys 26, bright-years 12, workshop 9, warm-country 3 |
| sleeper | 55.3 | 47.1 to 59.3 | 0.78 | green-valleys 25, comeback 10, warm-country 5, patchwork 4, long-game 3, two-countries 3 |
| rescue | 61.6 | 53.1 to 67.0 | 1.46 | green-valleys 26, warm-country 12, long-game 11, bright-years 1 |
| scatter | 52.8 | 46.5 to 57.7 | 0.04 | comeback 26, patchwork 22, green-valleys 1, two-countries 1 |
| spender | 60.8 | 55.8 to 65.5 | 0.00 | comeback 33, city-bedrooms 16, patchwork 1 |
| group-first | 61.6 | 59.7 to 66.6 | 0.80 | green-valleys 16, patchwork 4 |
| rescue-north_west | 53.3 | 47.6 to 60.8 | 1.80 | long-game 16, warm-country 2, green-valleys 1, two-countries 1 |
| rescue-north_east | 57.6 | 49.0 to 63.1 | 1.00 | warm-country 17, two-countries 3 |
| rescue-mid | 53.9 | 46.0 to 57.8 | 1.45 | warm-country 10, long-game 6, two-countries 3, green-valleys 1 |
| rescue-south_west | 57.6 | 49.1 to 61.6 | 1.40 | warm-country 12, long-game 6, green-valleys 2 |
| rescue-south_east | 61.4 | 51.4 to 68.3 | 1.60 | green-valleys 11, warm-country 5, long-game 3, bright-years 1 |

## South East Wales (`southeast`)

Model: public/board-model.southeast.json (hash 6f528f8fdf66), 10 councils. 20 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure. Took 53 seconds.

### Pass marks: 37 of 44 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events and the years' wear (E3) off: largest change from 2026 | 0.46 | <= 0.5 | pass |
| Doing nothing costs (note 5) | Autopilot median less 2026: all; hard future; kind future (hard wet-decades, kind quiet-years) | -6.2; -11.0; -2.0 | -8 to -4; -15 to -9; -3 to 3 | pass |
| Careless play holds about level (note 5) | random and scatter together: median less 2026, all; hard future (random +3.1; +0.5, scatter -4.4; -9.2) | -0.0; -5.8 | -3 to 3; -11 to -5 | pass |
| Good play gains (note 5) | Skilled and branch bots: median less 2026, lowest to highest | +5.8 (branch-made_here) to +15.3 (branch-valleys) | 8 to 15 | FAIL |
| The best is high and rare (note 5) | Skilled's top tenth in the kind future; share of Skilled runs at +20 or more | +23.2; 0.10 | >= +20; above 0 and <= 0.15 | pass |
| Hard and kind futures part the same play (note 5) | kind future less hard future, median over the bots above (narrowest to widest) | +8.7 (+3.0 branch-landscape to +11.2 branch-homes) | 8 to 12 | pass |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 21.3 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 0.75 | >= 0.85 | FAIL |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 1.00 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 3.5; -0.2 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (branch-valleys v autopilot) | 21.5 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-valleys) | 2.8 | <= 6 | pass |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.85 | >= 0.80; >= 0.60 | pass |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.43 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 18.1 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 2.4 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 7.5 | >= 8 | FAIL |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 3.33 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 3.33 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.63 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 5.14 | >= 3 | pass |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 8.0; 0.42 | >= 3; <= 0.5 | pass |
| Careless loses | Random loses at least one election: share of runs | 0.80 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 1.00 | >= 0.80 | pass |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (246) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 1.00 | >= 0.80 | pass |
| Laws pay | Skilled passes one law at its first chance: mean change to the 2050 result over the laws; weakest law (local-homes-rule) | 0.47; 0.00 | >= 0.5; >= -0.5 | FAIL |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.17) | 0.32 | >= 0.3 | pass |
| A lost election is not the end | runs with a loss (35): next won; median result, no loss less loss | 1.00; 3.8 | >= 0.70; <= 6 | pass |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 13.2; 0.66 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 4.28; 1.00 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 12.4; 1.00 | >= 10; > 0.5 | pass |
| Many endings are real | endings in a tenth of some bot's runs | 11 (city-bedrooms, comeback, joined-up-valleys, workshop, green-valleys, warm-country, patchwork, lost-years, long-game, bright-years, gamble) | >= 8 of 14 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.30 (green-valleys) | <= 0.40 | pass |
| Stories differ | 100 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 98; 0.17; 19 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (reactive) | 14.0 | <= 12 and < 21.3 | FAIL |
| Each branch has its day | branches top in some start and future | 2 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 34 | <= 40 | pass |
| The bots are fast enough | quick run, seconds | 53 | < 180 | pass |

### Range of results (Luke's note 5)

Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.

Futures: hard is wet-decades, kind is quiet-years (ranked by Autopilot's median in each).

| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |
|---|---|---|---|---|
| autopilot | -6.2 | -11.0 | -2.0 | +9.0 |
| random | +3.1 | +0.5 | +7.7 | +7.1 |
| reactive | +12.0 | +4.3 | +17.9 | +13.6 |
| branch-valleys | +15.3 | +11.4 | +19.7 | +8.3 |
| branch-made_here | +5.8 | +3.5 | +8.7 | +5.2 |
| branch-landscape | +12.5 | +12.6 | +15.5 | +3.0 |
| branch-homes | +6.9 | +3.7 | +14.9 | +11.2 |
| cardiff-first | +1.3 | -3.7 | +5.4 | +9.1 |
| skilled | +13.7 | +10.3 | +20.9 | +10.6 |
| sleeper | +7.0 | +6.1 | +12.2 | +6.0 |
| rescue | +6.9 | +6.0 | +12.9 | +6.8 |
| scatter | -4.4 | -9.2 | +0.4 | +9.7 |
| spender | +7.0 | +3.5 | +11.3 | +7.8 |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 39.1 | 34.1 to 43.2 | 0.00 | city-bedrooms 7, lost-years 7, patchwork 6 |
| random | 48.4 | 45.0 to 52.1 | 0.00 | comeback 7, patchwork 6, city-bedrooms 5, gamble 2 |
| reactive | 57.3 | 49.1 to 63.1 | 0.00 | comeback 10, patchwork 10 |
| branch-valleys | 60.6 | 56.4 to 64.9 | 1.00 | joined-up-valleys 19, bright-years 1 |
| branch-made_here | 51.1 | 48.4 to 54.5 | 1.00 | workshop 20 |
| branch-landscape | 57.8 | 56.1 to 60.8 | 1.00 | green-valleys 20 |
| branch-homes | 52.2 | 48.8 to 59.5 | 1.00 | warm-country 20 |
| cardiff-first | 46.6 | 41.5 to 50.6 | 0.00 | city-bedrooms 20 |
| skilled | 59.0 | 54.2 to 65.1 | 1.85 | green-valleys 10, workshop 6, warm-country 2, bright-years 2 |
| sleeper | 52.3 | 48.0 to 57.0 | 0.80 | green-valleys 10, workshop 6, comeback 4 |
| rescue | 52.2 | 50.2 to 57.8 | 1.35 | warm-country 11, long-game 6, green-valleys 2, workshop 1 |
| scatter | 40.9 | 35.9 to 45.5 | 0.00 | patchwork 18, comeback 1, lost-years 1 |
| spender | 52.3 | 48.7 to 56.6 | 0.00 | comeback 11, patchwork 9 |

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

### Luke's note 5, the range round (29 November 2026)

Owned: rule numbers and futures in model/board/, one new rule (E3) and two seams (board.yaml `rules`, P1 `wear_blamed`), ADR 0013. The tables above are the full runs after this round (200 game numbers each). The targets are Luke's note 5, checked by the script every run (bots-marks-range.ts): Autopilot is doing nothing, Random and Scatter together are careless, Skilled and each branch bot are good, Skilled's top tenth in the kind future is the best. The hard and kind futures are the ones where Autopilot's median ends lowest and highest: on both boards the wet decades and quiet years.

**What changed.**

- **The years press on (E3, new).** From 2030 each future track above `calm` 0.3 wears at exposed councils: weather 0.33 a year off Homes and Nature (by flood and tip risk), the economy 0.28 off Work (by employer risk), prices 0.16 off Homes and Health (by real house prices), age 0.04 off Health (by the real share over 65). A risk at its lowest step still feels 0.6 of it; three projects working in a council take 0.65 of it off (fewer, less). Below `calm` places mend a little.
- **Futures.** The wet decades are wetter (weather 0.5 to 0.95), work rewritten and the squeeze lean on their own track, quiet years sit near calm (0.28 to 0.48). Outside events are unchanged: 9 to 11 severity points in every game.
- **People (P1).** They blame you for half the wear (`wear_blamed` 0.5), expect a little better in your first term (`expect_points` 0 to 0.1), expect less more each win (`expect_rise` 0.16 to 0.08), remember longer (`memory_per_year` 0.7746 to 0.85), and a lost election takes back two wins' worth of expectation (`loss_eases` 1 to 2).
- **Rising councils (R2).** 0.2 coins a year each (was 0.5) and 0.5 once the region turns (was 1), so a kind future does not run away with the best games.
- **Joined-up branch.** The station quarter lifts Homes 1.25 and Work 1.0 (was 0.975 and 0.78) and lowers employer risk a step, as does Work comes up the line; buses that meet the trains lift Work 0.55 (was 0.438). Its bot ended below good play on both boards.
- **All Wales's own numbers (board.yaml `rules`).** B1 6 coins a year and 12 at the start (was the South East's 4 and 8); E3 work 0.22, prices 0.13, age 0.032; P3 passed over after 3 years at 0.3 a year, so won well in 2030 needs a start in four groups. Its own regional park (boards/wales/branch.yaml) lands near where it stands.

**Range, before and after** (median result less 2026; before from the previous full tables, where a future made under a point of difference):

| Bot | All Wales before | All Wales after (hard; kind) | South East before | South East after (hard; kind) |
|---|---|---|---|---|
| autopilot | -0.1 | -5.8 (-12.9; -2.8) | +0.7 | -5.7 (-11.0; -2.3) |
| random | +2.1 | -1.1 (-6.0; +1.7) | +10.0 | +3.9 (+0.7; +7.2) |
| scatter | +9.3 | +0.3 (-5.6; +3.6) | +3.5 | -3.8 (-9.5; -0.2) |
| branch-valleys | +7.9 | +9.9 (+4.7; +14.4) | +19.1 | +10.9 (+6.9; +16.7) |
| branch-made_here | +14.3 | +11.3 (+4.4; +13.1) | +13.9 | +10.2 (+4.2; +11.8) |
| branch-landscape | +15.4 | +10.2 (+8.6; +13.3) | +20.5 | +14.1 (+13.7; +17.4) |
| branch-homes | +10.4 | +12.0 (+5.0; +15.2) | +18.5 | +9.6 (+4.8; +14.0) |
| skilled | +14.2 | +12.6 (+7.7; +17.1) | +28.4 | +14.5 (+10.7; +19.3) |

**Marks, before and after.** All Wales 26 of 42 (last full) to 38 of 46; South East 35 of 39 to 40 of 43. All five note 5 marks pass on both boards; luck does not decide 11.5 (All Wales) and 12.0 (South East, at the mark). The two All Wales marks that slipped in the round before are back: Skilled with two keystones 1.00 (was 0.56) and a lost election won back 0.82 (was 0.64). No wipe-out 0.97 and 0.95. South East first never wins well (0 runs, was 0.95).

**Moved the wrong way, still open.** Place matters fell on the South East (12.1 to 6.8; All Wales 1.7 to 4.2, both under 8): the wear lands on every place, so a good build anywhere holds some of it off. On All Wales, Skill still wins fell from 0.67 to 0.44 (Skilled wins strongly, then expectations and the 2034 or 2038 election go against it), depth beats spread is now -3.4 (Spreader's fresh starts put a project in more councils, and more councils are held against the wear), and a late start recovers 0.47 of Skilled's gain (mark 0.5). South East first ends 7.1 below Skilled (mark 10). Stories differ and each branch has its day fail as before (each branch now 3 of 4 on All Wales, was 1).

### Luke's note 5, the extremes (29 November 2026)

Owned: two endings, The lost years and The bright years, named by the result band alone (`result`, ADR 0014), with their letters and end screen words, and a new G1 param, `band_much_better` 20 (a game rule, tune). Much worse stays at `band_much` 10. The tables above are the full runs after this change (200 game numbers each, 2600 strategy bot runs a board). No rule that moves play changed, so every result and every other mark is as in the range round: All Wales 38 of 46, South East 40 of 43.

**Why much better moved.** With even bands at 10 points, much better was 37 in 100 of all South East runs (all 200 of branch-landscape, 185 of Skilled) and 26 in 100 on All Wales, so a triumph ending there would have swallowed good play ("No ending swallows the rest" would have read about 0.7). At 20 points it is the best of good play in a kind future, as Luke's targets say.

**How often each board reaches the extremes** (share of the 2600 strategy bot runs):

| | All Wales | South East |
|---|---|---|
| The lost years (much worse, 10 or more below 2026) | 48 runs, 1.8 in 100: Autopilot 48 of 200 | 63 runs, 2.4 in 100: Autopilot 48 of 200, Scatter 15 of 200 |
| The bright years (much better, 20 or more above 2026) | 13 runs, 0.5 in 100: Skilled 13 of 200 | 23 runs, 0.9 in 100: Skilled 23 of 200 |
| Worst and best run, less 2026 | -13.6 (Autopilot, wet decades); +23.5 (Skilled, quiet years) | -12.3 (Autopilot, wet decades); +24.8 (Skilled, quiet years) |

Endings marks: Many endings are real 11 on both boards (The lost years counts on both, through Autopilot; The bright years on the South East, through Skilled); No ending swallows the rest 0.34 (All Wales) and 0.30 (South East).

### Luke's note 5, the join (29 November 2026)

The full runs above were played again after the tune and endings rounds joined, on hashes 4c10cdf65e01 (All Wales) and 2059fa486341 (South East): every mark and every figure is as the two rounds reported (All Wales 38 of 46, South East 40 of 43, all five note 5 marks met on both). The join then gave rule E3's card its sources (ons_affordability, nomis_mye, statswales_flood: the real figures it reads), which moves the hashes to edd59b4080a5 and ec159179b45f with no change to play, so the tables stand.

Two games in the browser at Fast on All Wales (end screens in design/shots-build/range/join/): doing nothing at all in the wet decades (game 2001) ended 31.4, 16.4 below 2026, The lost years on its smoked stock, every election lost with no council behind; Skilled's choices in quiet years (game 2000) ended 64.0, 16.2 above 2026 and 18.7 above doing nothing, The workshop, elections won.

### After the coast fix (29 November 2026)

Carmarthenshire, Neath Port Talbot, Bridgend and Monmouthshire gained the coast flag (model/authorities.yaml). The tables above are the runs after this entry: All Wales quick (hash 86c139707a63), South East full (hash 1834d254c181). The machine was shared, so both fail the speed mark on time alone.

**What the coast did.** Measured A to B on the same code, with the four flags taken out of a copy of the compiled model. All Wales quick: 37 of 46 either way, every branch bot within 0.7 points, all five note 5 marks met. Each branch has its day went 3 to 2 of 4 (a cell of one or two games each). South East quick: 36 of 43 without the flags, 37 with, Skilled 13.6 to 15.3. The coast did not cause the South East failures below: they show without it.

**What had moved since the last full South East run (hash 2059fa486341).** Branch-valleys rose from 10.9 to 15.5 and branch-landscape from 14.1 to 15.2, both over the good play mark of 15 (note 5). Thought beats reaction (0.81) and luck does not decide (12.5) now fail too; both did so without the coast.

**Changed: the station quarter lifts Homes 1.18 and Work 0.94** (projects.yaml, was 1.25 and 1.0). Branch-valleys 15.5 to 14.3 on the South East, 9.8 to 9.0 on All Wales (mark 8). Nothing else moved.

**Still open: branch-landscape 15.2 on the South East.** Wetlands on the coast at nature 0.85 (was 0.976) brings it to 14.6 and the South East to 38 of 43, every note 5 mark met. On All Wales the same trim drops Skilled's best kind-future tenth to +18.7, with no run at +20, so the shared entry stays. NEEDS "[clear balance]" asks for a South East copy. Tried and dropped: a trimmed regional park, rivers-room, farms-hold-water and slow-the-water (each left landscape over 15 or cost Skilled the early mark).

## North Wales (`north`)

Model: public/board-model.north.json (hash 4ecf6055b33e), 6 councils. 20 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure. Took 29 seconds.

### Pass marks: 31 of 44 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events and the years' wear (E3) off: largest change from 2026 | 0.42 | <= 0.5 | pass |
| Doing nothing costs (note 5) | Autopilot median less 2026: all; hard future; kind future (hard wet-decades, kind quiet-years) | -4.7; -9.2; -0.2 | -8 to -4; -15 to -9; -3 to 3 | pass |
| Careless play holds about level (note 5) | random and scatter together: median less 2026, all; hard future (random +6.5; +4.2, scatter -3.5; -8.3) | +1.2; -3.2 | -3 to 3; -11 to -5 | FAIL |
| Good play gains (note 5) | Skilled and branch bots: median less 2026, lowest to highest | +8.5 (branch-made_here) to +20.7 (branch-valleys) | 8 to 15 | FAIL |
| The best is high and rare (note 5) | Skilled's top tenth in the kind future; share of Skilled runs at +20 or more | +22.9; 0.30 | >= +20; above 0 and <= 0.15 | FAIL |
| Hard and kind futures part the same play (note 5) | kind future less hard future, median over the bots above (narrowest to widest) | +6.6 (+2.3 branch-made_here to +11.0 branch-homes) | 8 to 12 | FAIL |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 23.9 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 1.00 | >= 0.85 | pass |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 1.00 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 5.2; -0.1 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (branch-valleys v cardiff-first) | 26.3 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-valleys) | 7.4 | <= 6 | FAIL |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.70 | >= 0.80; >= 0.60 | pass |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | n/a | >= 2 | n/a |
| Together beats scattered | Skilled median less Scatter median | 22.9 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 0.1 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 6.5 | >= 8 | FAIL |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 3.05 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 4.41 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.69 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 2.66 | >= 3 | FAIL |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 7.0; 0.48 | >= 2; <= 0.5 | pass |
| Careless loses | Random loses at least one election: share of runs | 0.60 | >= 0.70 | FAIL |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 1.00 | >= 0.80 | pass |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (83) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 0.80 | >= 0.80 | pass |
| Laws pay | Skilled passes one law at its first chance: mean change to the 2050 result over the laws; weakest law (visitor-levy) | 1.08; 0.52 | >= 0.5; >= -0.5 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.17) | 0.33 | >= 0.3 | pass |
| A lost election is not the end | runs with a loss (12): next won; median result, no loss less loss | 1.00; 6.9 | >= 0.70; <= 6 | FAIL |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 14.4; 0.60 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 3.01; 1.00 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 25.0; 0.65 | >= 10; > 0.5 | pass |
| Many endings are real | endings in a tenth of some bot's runs | 10 (city-bedrooms, comeback, bright-years, workshop, green-valleys, warm-country, patchwork, joined-up-valleys, lost-years, gamble) | >= 8 of 14 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.34 (green-valleys) | <= 0.40 | pass |
| Stories differ | 100 Skilled and branch runs: six-chapter sequences; largest chapter share (town-turns); chapters seen | 93; 0.17; 19 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (branch-homes) | 12.5 | <= 12 and < 23.9 | FAIL |
| Each branch has its day | branches top in some start and future | 1 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 31 | <= 40 | pass |
| The bots are fast enough | quick run, seconds | 29 | < 180 | pass |

### Range of results (Luke's note 5)

Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.

Futures: hard is wet-decades, kind is quiet-years (ranked by Autopilot's median in each).

| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |
|---|---|---|---|---|
| autopilot | -4.7 | -9.2 | -0.2 | +9.1 |
| random | +6.5 | +4.2 | +9.4 | +5.3 |
| reactive | +13.6 | +12.2 | +18.9 | +6.7 |
| branch-valleys | +20.7 | +16.1 | +24.0 | +7.9 |
| branch-made_here | +8.5 | +7.3 | +9.7 | +2.3 |
| branch-landscape | +8.8 | +8.1 | +11.9 | +3.9 |
| branch-homes | +13.3 | +8.2 | +19.2 | +11.0 |
| cardiff-first | -5.6 | -11.1 | -1.3 | +9.8 |
| skilled | +19.4 | +18.3 | +22.7 | +4.4 |
| sleeper | +9.8 | +4.3 | +15.2 | +10.8 |
| rescue | +14.3 | +13.0 | +17.0 | +4.0 |
| scatter | -3.5 | -8.3 | +0.7 | +9.1 |
| spender | +12.3 | +8.9 | +14.7 | +5.8 |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 47.3 | 40.5 to 51.6 | 0.00 | city-bedrooms 16, lost-years 3, comeback 1 |
| random | 58.4 | 55.0 to 63.4 | 0.00 | comeback 10, city-bedrooms 8, gamble 1, patchwork 1 |
| reactive | 65.5 | 63.3 to 70.6 | 0.00 | city-bedrooms 14, comeback 5, bright-years 1 |
| branch-valleys | 72.6 | 67.7 to 75.9 | 1.00 | bright-years 12, joined-up-valleys 8 |
| branch-made_here | 60.5 | 58.3 to 62.2 | 1.00 | workshop 20 |
| branch-landscape | 60.7 | 59.3 to 63.8 | 1.00 | green-valleys 20 |
| branch-homes | 65.2 | 57.7 to 70.1 | 1.00 | warm-country 18, bright-years 2 |
| cardiff-first | 46.4 | 40.7 to 50.4 | 0.00 | city-bedrooms 13, lost-years 7 |
| skilled | 71.3 | 68.8 to 74.7 | 1.70 | green-valleys 14, bright-years 6 |
| sleeper | 61.7 | 54.8 to 66.7 | 0.65 | green-valleys 10, comeback 6, workshop 3, patchwork 1 |
| rescue | 66.2 | 62.8 to 69.3 | 0.85 | warm-country 17, comeback 3 |
| scatter | 48.5 | 43.2 to 52.5 | 0.00 | patchwork 15, gamble 3, comeback 2 |
| spender | 64.3 | 60.7 to 66.4 | 0.00 | comeback 13, city-bedrooms 7 |

## Mid and West Wales (`midwest`)

Model: public/board-model.midwest.json (hash 5119870bf3fc), 5 councils. 20 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure. Took 24 seconds.

### Pass marks: 31 of 44 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events and the years' wear (E3) off: largest change from 2026 | 0.07 | <= 0.5 | pass |
| Doing nothing costs (note 5) | Autopilot median less 2026: all; hard future; kind future (hard wet-decades, kind quiet-years) | -6.1; -13.1; -0.9 | -8 to -4; -15 to -9; -3 to 3 | pass |
| Careless play holds about level (note 5) | random and scatter together: median less 2026, all; hard future (random +7.3; +3.0, scatter -5.6; -12.2) | +1.3; -4.5 | -3 to 3; -11 to -5 | FAIL |
| Good play gains (note 5) | Skilled and branch bots: median less 2026, lowest to highest | +3.1 (branch-landscape) to +18.6 (branch-valleys) | 8 to 15 | FAIL |
| The best is high and rare (note 5) | Skilled's top tenth in the kind future; share of Skilled runs at +20 or more | +25.3; 0.15 | >= +20; above 0 and <= 0.15 | pass |
| Hard and kind futures part the same play (note 5) | kind future less hard future, median over the bots above (narrowest to widest) | +10.1 (+4.2 branch-made_here to +12.5 branch-homes) | 8 to 12 | pass |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 23.2 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 0.95 | >= 0.85 | pass |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 0.95 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 5.5; 0.1 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (branch-valleys v autopilot) | 24.7 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-valleys) | 6.1 | <= 6 | FAIL |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.35 | >= 0.80; >= 0.60 | FAIL |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.60 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 20.9 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | -0.3 | > 0 | FAIL |
| Place matters | Skilled median less Skilled at random sites | 4.9 | >= 8 | FAIL |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 2.94 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 3.63 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.72 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 3.39 | >= 3 | pass |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 7.0; 0.51 | >= 2; <= 0.5 | FAIL |
| Careless loses | Random loses at least one election: share of runs | 0.75 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 1.00 | >= 0.80 | pass |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (92) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 0.70 | >= 0.80 | FAIL |
| Laws pay | Skilled passes one law at its first chance: mean change to the 2050 result over the laws; weakest law (flood-plain-rule) | 1.96; 0.78 | >= 0.5; >= -0.5 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.05) | 0.33 | >= 0.3 | pass |
| A lost election is not the end | runs with a loss (23): next won; median result, no loss less loss | 1.00; 7.0 | >= 0.70; <= 6 | FAIL |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 15.5; 0.72 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 2.32; 1.00 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 9.4; 1.00 | >= 10; > 0.5 | FAIL |
| Many endings are real | endings in a tenth of some bot's runs | 11 (city-bedrooms, patchwork, joined-up-valleys, workshop, green-valleys, warm-country, comeback, lost-years, gamble, bright-years, holding-line) | >= 6 of 14 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.30 (green-valleys) | <= 0.40 | pass |
| Stories differ | 100 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 97; 0.17; 19 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (reactive) | 13.0 | <= 12 and < 23.2 | FAIL |
| Each branch has its day | branches top in some start and future | 1 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 31 | <= 40 | pass |
| The bots are fast enough | quick run, seconds | 24 | < 180 | pass |

### Range of results (Luke's note 5)

Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.

Futures: hard is wet-decades, kind is quiet-years (ranked by Autopilot's median in each).

| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |
|---|---|---|---|---|
| autopilot | -6.1 | -13.1 | -0.9 | +12.2 |
| random | +7.3 | +3.0 | +13.2 | +10.2 |
| reactive | +12.7 | +6.0 | +18.8 | +12.8 |
| branch-valleys | +18.6 | +12.7 | +22.8 | +10.1 |
| branch-made_here | +12.5 | +10.5 | +14.7 | +4.2 |
| branch-landscape | +3.1 | +2.8 | +7.0 | +4.2 |
| branch-homes | +10.8 | +4.1 | +16.6 | +12.5 |
| cardiff-first | +5.9 | +0.5 | +9.7 | +9.2 |
| skilled | +15.3 | +14.9 | +21.1 | +6.2 |
| sleeper | +9.4 | +5.2 | +14.6 | +9.4 |
| rescue | +15.1 | +11.0 | +19.6 | +8.6 |
| scatter | -5.6 | -12.2 | -0.0 | +12.2 |
| spender | +10.9 | +6.3 | +16.2 | +9.9 |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 49.0 | 42.0 to 54.2 | 0.00 | city-bedrooms 15, lost-years 5 |
| random | 62.4 | 57.7 to 68.2 | 0.05 | comeback 11, city-bedrooms 3, gamble 3, patchwork 2, joined-up-valleys 1 |
| reactive | 67.8 | 60.9 to 74.0 | 0.00 | patchwork 10, comeback 5, holding-line 5 |
| branch-valleys | 73.7 | 67.5 to 78.3 | 1.00 | joined-up-valleys 15, bright-years 5 |
| branch-made_here | 67.6 | 65.0 to 70.5 | 1.00 | workshop 20 |
| branch-landscape | 58.3 | 56.5 to 62.7 | 1.00 | green-valleys 20 |
| branch-homes | 66.0 | 58.9 to 70.8 | 1.00 | warm-country 20 |
| cardiff-first | 61.0 | 55.6 to 64.1 | 0.00 | city-bedrooms 20 |
| skilled | 70.5 | 69.1 to 75.7 | 1.30 | green-valleys 10, warm-country 6, bright-years 3, city-bedrooms 1 |
| sleeper | 64.6 | 58.7 to 70.1 | 0.60 | comeback 10, green-valleys 5, workshop 2, warm-country 1, patchwork 1, city-bedrooms 1 |
| rescue | 70.3 | 65.5 to 74.7 | 0.95 | warm-country 19, patchwork 1 |
| scatter | 49.6 | 42.7 to 54.8 | 0.00 | patchwork 11, city-bedrooms 5, lost-years 4 |
| spender | 66.0 | 61.4 to 71.3 | 0.00 | comeback 19, city-bedrooms 1 |

## South West Wales (`southwest`)

Model: public/board-model.southwest.json (hash f1ade6f433ae), 5 councils. 20 game numbers, every start in turn, futures drawn from the game number. 200 random search runs, 6 games for the idle, compounding and law measures, 20 each for Skilled at random sites, for Spreader and for the lever measure. Took 25 seconds.

### Pass marks: 33 of 44 met

| Claim | Measure | Value | Pass mark | Result |
|---|---|---|---|---|
| Nothing slides by itself | no actions, events and the years' wear (E3) off: largest change from 2026 | 0.35 | <= 0.5 | pass |
| Doing nothing costs (note 5) | Autopilot median less 2026: all; hard future; kind future (hard wet-decades, kind quiet-years) | -7.0; -15.0; -0.7 | -8 to -4; -15 to -9; -3 to 3 | pass |
| Careless play holds about level (note 5) | random and scatter together: median less 2026, all; hard future (random +5.9; +0.2, scatter -7.4; -14.3) | +0.0; -8.2 | -3 to 3; -11 to -5 | pass |
| Good play gains (note 5) | Skilled and branch bots: median less 2026, lowest to highest | +4.1 (branch-made_here) to +18.2 (branch-valleys) | 8 to 15 | FAIL |
| The best is high and rare (note 5) | Skilled's top tenth in the kind future; share of Skilled runs at +20 or more | +28.5; 0.35 | >= +20; above 0 and <= 0.15 | FAIL |
| Hard and kind futures part the same play (note 5) | kind future less hard future, median over the bots above (narrowest to widest) | +12.6 (+6.7 branch-landscape to +15.3 branch-valleys) | 8 to 12 | FAIL |
| Skill beats autopilot | Skilled beats Autopilot, same game; median gap | 1.00; 27.1 | >= 0.95; >= 15 | pass |
| Thought beats reaction | Skilled beats Reactive, same game | 0.80 | >= 0.85 | FAIL |
| Thought beats spending | Skilled beats Spender (every coin on the cheapest build), same game | 0.95 | >= 0.85 | pass |
| Things move early | result at the 2030 election less 2026, median: Skilled; Autopilot | 5.5; 0.1 | >= 3; -1 to 1 | pass |
| Strategies end far apart | highest bot median less lowest (branch-valleys v scatter) | 25.5 | >= 18 | pass |
| Good strategies stay close | best branch median less second (branch-valleys) | 5.5 | <= 6 | pass |
| Keystones can be reached | lowest share of a branch bot's runs with its own keystone; Skilled with two | 1.00; 0.55 | >= 0.80; >= 0.60 | FAIL |
| You cannot have it all | 200 random runs: four keystones; three | 0; 0.000 | 0; < 0.05 | pass |
| Early choices compound | a free joined tier 1 project in Skilled's game: effect by 2050, 2027 over 2039 (median) | 2.58 | >= 2 | pass |
| Together beats scattered | Skilled median less Scatter median | 25.0 | >= 6 | pass |
| Depth beats spread | Skilled median less Spreader (always takes a fresh start when one is on offer) | 0.6 | > 0 | pass |
| Place matters | Skilled median less Skilled at random sites | 6.3 | >= 8 | FAIL |
| Paths part over time | branch bots: distance in 2050 / in 2034 | 3.20 | >= 2.0 | pass |
| Strategies build different Waleses | branch bots: distance between / within | 2.99 | >= 2.0 | pass |
| The difference is on the map | measures 2+ apart, branch-made_here v branch-landscape | 0.77 | >= 0.25 | pass |
| People end up in different places | valley young adults in 2050 (in 100): highest bot median less lowest | 4.46 | >= 3 | pass |
| No runaway | young adult share against 2026, any council, any run | 0.850 to 1.500 | 0.6 to 1.5 | pass |
| Tipping points happen, and differ | momentum changes, median Skilled run; risen councils in common, branch bots | 7.0; 0.55 | >= 2; <= 0.5 | FAIL |
| Careless loses | Random loses at least one election: share of runs | 0.75 | >= 0.70 | pass |
| Skill still wins | Skilled wins 4 of 5 elections or more: share of runs | 1.00 | >= 0.80 | pass |
| Coins have a use | Skilled: coins lost to a full purse, share of coins earned | 0.000 | < 0.10 | pass |
| A lever exists | Skilled: councils under 5 at an election (88) that one build there, paid from a year's coins, lifts to 5 within 4 years | 1.00 | >= 0.90 | pass |
| No wipe-out | Random keeps 2 or more councils backing at every election after 2034: share of runs | 0.65 | >= 0.80 | FAIL |
| Laws pay | Skilled passes one law at its first chance: mean change to the 2050 result over the laws; weakest law (farms-paid-for-nature) | 1.07; 0.08 | >= 0.5; >= -0.5 | pass |
| Laws cost | largest change a law makes to one council's Backing 4 years on (weakest law 0.17) | 0.33 | >= 0.3 | pass |
| A lost election is not the end | runs with a loss (20): next won; median result, no loss less loss | 1.00; 4.8 | >= 0.70; <= 6 | pass |
| A late start recovers | Sleeper median less Autopilot; share of Skilled's gain | 17.2; 0.70 | >= 8; >= 0.5 | pass |
| The lowest can come back | Rescue: lowest council's mean by 2050 (median change); share where it rose | 3.67; 1.00 | >= 1.5; >= 0.80 | pass |
| Cities first does not win | Skilled median less Cardiff first; share in Two countries or City and bedrooms | 20.9; 1.00 | >= 10; > 0.5 | pass |
| Many endings are real | endings in a tenth of some bot's runs | 11 (city-bedrooms, patchwork, bright-years, workshop, green-valleys, warm-country, comeback, joined-up-valleys, lost-years, holding-line, long-game) | >= 6 of 14 | pass |
| No ending swallows the rest | largest ending share, branch bots and Skilled | 0.26 (warm-country) | <= 0.40 | pass |
| Stories differ | 100 Skilled and branch runs: six-chapter sequences; largest chapter share (keystone-opened); chapters seen | 96; 0.17; 19 of 24 | >= 40; <= 0.50; all 24 | FAIL |
| Luck does not decide | widest 10th to 90th spread (sleeper) | 15.8 | <= 12 and < 27.1 | FAIL |
| Each branch has its day | branches top in some start and future | 2 of 4 | all four | FAIL |
| The fairness rule holds | outside severity per game number, lowest to highest | 9 to 11 | 9 to 11 | pass |
| The clock is exact | replay of a log; tick every step against advance (the two year equivalence is clock-equivalence.test.ts) | equal; equal | byte equal; byte equal | pass |
| The player can keep up | times the clock pauses for the player on the default settings, median Skilled game | 33 | <= 40 | pass |
| The bots are fast enough | quick run, seconds | 25 | < 180 | pass |

### Range of results (Luke's note 5)

Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.

Futures: hard is wet-decades, kind is quiet-years (ranked by Autopilot's median in each).

| Bot | Median less 2026 | Hard future | Kind future | Kind less hard |
|---|---|---|---|---|
| autopilot | -7.0 | -15.0 | -0.7 | +14.2 |
| random | +5.9 | +0.2 | +10.4 | +10.2 |
| reactive | +16.0 | +7.8 | +23.5 | +15.6 |
| branch-valleys | +18.2 | +8.9 | +24.2 | +15.3 |
| branch-made_here | +4.1 | +1.6 | +9.3 | +7.7 |
| branch-landscape | +9.0 | +8.2 | +14.9 | +6.7 |
| branch-homes | +12.6 | +6.0 | +18.7 | +12.7 |
| cardiff-first | -3.2 | -9.3 | +4.4 | +13.6 |
| skilled | +17.6 | +13.7 | +26.1 | +12.4 |
| sleeper | +10.2 | +2.8 | +18.3 | +15.6 |
| rescue | +7.3 | +2.6 | +16.9 | +14.3 |
| scatter | -7.4 | -14.3 | +0.1 | +14.4 |
| spender | +11.3 | +6.1 | +18.8 | +12.7 |

### Bots

| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |
|---|---|---|---|---|
| autopilot | 41.3 | 33.3 to 47.1 | 0.00 | city-bedrooms 12, lost-years 7, comeback 1 |
| random | 54.2 | 48.4 to 58.6 | 0.00 | city-bedrooms 9, comeback 6, patchwork 5 |
| reactive | 64.3 | 55.9 to 71.2 | 0.00 | city-bedrooms 7, bright-years 4, comeback 3, holding-line 3, patchwork 3 |
| branch-valleys | 66.5 | 57.2 to 72.3 | 1.00 | joined-up-valleys 11, bright-years 8, comeback 1 |
| branch-made_here | 52.4 | 49.8 to 57.5 | 1.00 | workshop 20 |
| branch-landscape | 57.3 | 55.4 to 62.8 | 1.00 | green-valleys 20 |
| branch-homes | 60.9 | 54.1 to 66.9 | 1.00 | warm-country 20 |
| cardiff-first | 45.1 | 38.6 to 52.7 | 0.00 | city-bedrooms 20 |
| skilled | 65.9 | 59.7 to 74.3 | 1.55 | bright-years 7, warm-country 6, workshop 3, joined-up-valleys 3, city-bedrooms 1 |
| sleeper | 58.5 | 50.7 to 66.6 | 0.55 | comeback 11, workshop 4, green-valleys 3, joined-up-valleys 2 |
| rescue | 55.6 | 50.3 to 65.1 | 1.25 | warm-country 7, joined-up-valleys 6, workshop 4, long-game 3 |
| scatter | 40.9 | 33.9 to 48.2 | 0.00 | patchwork 13, lost-years 7 |
| spender | 59.6 | 53.4 to 66.8 | 0.00 | comeback 11, city-bedrooms 9 |
