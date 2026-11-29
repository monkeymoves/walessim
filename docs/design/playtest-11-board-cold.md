# Playtest 11: cold round 4 of the board game (All Wales)

*29 November 2026, local build at http://localhost:4193/#/bwrdd, after fix round 3, the range round (Luke's note 5) and the first-impressions round (notes 6 to 9). Eight fresh personas (paradox, student, bangor, cymraeg, economist, pupil, powys, reviewer), two games each, all on All Wales from "Play on the map". Marked against sections 13.1 and 16.6 of `docs/design/v2-board.md` and the v3 marks in `docs/design/v3-wales.md` section 5. Screenshots are in `design/shots-build/bcold4-<persona>/`. The judge read every end screen (`game1-end-*.png`, `game2-end-*.png`, text read by OCR on slices of `game1-end-full.png` and `game2-end-full.png`) and set the key from `model/board/` and `src/board/`. Caveats: cymraeg, pupil and reviewer let a script run parts of their games, so their waits and missed cards after 2030 are thin evidence.*

**Verdict: the round fails.** The difference test passes for the first time (7 of 8 give three true lines). First impressions are good: 5 to 8 seconds to know what to click, 8 of 8 would send it to a friend. But every fun-side mark fell back a little, all 8 said there was a time when nothing they did could matter, and all 8 met a held clock where they did not know what it wanted. Two things drive most of it. First, the headline barely moves for a person: 16 human games ended between 44.1 and 53.6 against 47.8 in 2026, and three players won four or five elections and were told they left Wales worse. Second, the held clock waits on things the player cannot see or reach: a visit's Choose button below the fold, a build menu that eats Play, a laws sheet whose close button scrolls away, a deal that must be picked before Carry on.

## The marks

| Mark | Bar | Result | Pass |
|---|---|---|---|
| Fun | Median 8, nobody below 7 | Game 1 median 6.5, low 5 (cymraeg). Game 2 median 6, low 4 (powys, careless) | Fail |
| Clarity | Median 7, nobody below 6 | Game 1 median 6, low 5. Game 2 median 6, low 5 | Fail |
| Play again | Median 8, 6 of 8 name a next try | Game 1 median 6, low 6. Game 2 median 6, low 4 (student, careless). All 8 named a third game (the sheet asked) | Fail |
| Comprehension | 13 of 16 each (here 15.5 of 19), no question wrong for 3 or more | 15.5 to 19 each. Q11 wrong for 3 (student, cymraeg, reviewer) | Fail |
| Difference test | 6 of 8 three true lines; different endings or a different lowest council | 7 of 8 (economist 2). 7 of 8 got two named endings; economist got The warm country twice, lowest Vale of Glamorgan then Bridgend | Pass |
| "Is this it?" | Personas 1 and 8 say yes and name it | Paradox yes (the four-year game, Visit mini-games, the Wales you did not build, keystones, run codes). Reviewer was not asked this round | Not proven |
| The map | 7 of 8 name the map, a council or a link; nobody names the bars | 8 of 8 name the council panel; nobody names the map itself; pupil ("list and bars") and reviewer ("six bars") name the bars | Fail |
| Sources | 4 of 8 open a source, real figure or rule book unprompted | 7 of 8 (powys only glanced) | Pass |
| First build | 7 of 8 within 90 seconds | 9 to 13 actions (median 11.5, up from 9.5). Seconds not recorded | Not proven |
| Welsh | No English left; every stiff phrase logged | Cymraeg played both games in Welsh, no English left; bangor's check agrees. Phrases logged below | Pass |
| The clock | 6 of 8 pause and change speed untold; nobody rushed | All 8 paused, but all 8 were told by the start screen or the guide. 5 rushed (paradox, bangor, economist, powys, reviewer) | Fail |
| The retell | 6 of 8 true | 8 of 8 (student half: "won three", the board shows four) | Pass |
| Not doomed | At most 1 of 8 say yes | 8 of 8 yes, nearly all "the score sat flat whatever I built" | Fail |
| A losing game | Two careless players rate the ending 7+ and name a change | Powys 7, student 6. Both named a change | Fail |
| Held clock (v3) | Nobody leaves it untouched over 10 s; 0 of 8 "did not know what it wanted" | 8 of 8 report waits of 15 s to a minute; 8 of 8 did not know what it wanted at least once (3 to 6 times each) | Fail |
| Local facts (v3) | Every wrong local fact fixed | None wrong reported. Bangor: no North board on the picker, and no letter from the North in two games | Pass |
| First impressions | Seconds to know what to click; promise kept; send to a friend | 5 to 8 s (median 5.5). Promise kept "mostly" by 8, but 4 of 8 caught that the letter was not from "a young person". 8 of 8 would send it, each to a niche friend | Pass, with the letter fault |
| Length | 12 to 25 minutes | Not recorded | Not proven |

Fun, clarity, play again, game 1 then game 2: paradox 7/6/7, 8/7/8; student 7/6/6, 5/5/4; bangor 6/6/6, 5/5/5; cymraeg 5/5/6, 6/6/7; economist 6/5/6, 6/6/5; pupil 7/6/6, 8/6/7; powys 7/7/7, 4/5/5; reviewer 6/7/6, 6/6/7. Ending worth reading: paradox 7, 8; student 8, 6; bangor 6, 5; cymraeg 7, 7; economist 6, 6; pupil 6, 7; powys 8, 7; reviewer 6, 7.

Results (Left for 2050, 2026 was 47.8): paradox 44.5, 49.5; student 50.3, 49.9 (careless); bangor 44.4, 47.9; cymraeg 44.9, 49.0; economist 53.6, 53.6; pupil 49.5, 51.3; powys 50.5, 44.1 (careless); reviewer 45.3, 46.6. Against doing nothing: +1.8 to +14.5. The bots' good play is +8 to +15 on 2026; no person reached +6.

## Comprehension, marked

Key: Q1 backing out of 10 (backs at 5) with Why?, six bars with a 2026 tick, Asking for, what holds it under 5, real figures with a source, commute, rail and river links, groups, risks, your projects, Build. Q2 on All Wales 12 coins at the start and 6 a year (B1, `boards/wales/board.yaml`), more as Work and pay grows, 0.2 a year from each council on the rise (R2), less running costs and from 2038 the care bill (B2); purse 24, more is lost. Q3 "Working from" on the card, a ring, then "is working now" and a blue mark. Q4 effects spread along commute, rail and river links; young adults move along commutes. Q5 Pause or Space; Steady, Brisk, Fast. Q7 asks for its two weakest (P7), expects more each term (P1), passed over (P3, All Wales), a law, a broken deal or promise. Q8 three working starters of one branch open its bigger tier; the named bigger project in two councils opens the keystone (`model/board/tree.yaml`). Q10 win with more than half the people; won well needs two thirds and most councils in 4 of 5 groups; won one law, won well two; lost: no law and a deal (P4, P6). Q11 R2: the six together 0.6 better over four years pulls young adults and work in, backs you more, adds 0.2 coin; slipping is the reverse. Q12 Left for 2050 decides. Q18 the home page says "a young person writes": the honest answer is "partly".

H half. Starred: the game made the right answer hard.

| Persona | Not right | Score of 19 |
|---|---|---|
| paradox | none | 19 |
| student | Q4 H, Q11 W*, Q14 H (three wins, the board shows four) | 17 |
| bangor | Q4 H, Q6 H (no cause), Q8 H (starters from two branches) | 17.5 |
| cymraeg | Q4 W, Q8 H, Q11 W*, Q13 H, Q17 H | 15.5 |
| economist | Q8 H (a Welsh school named as a Good homes starter), Q11 H* | 18 |
| pupil | Q4 H, Q11 H* | 18 |
| powys | Q4 H, Q11 H* | 18 |
| reviewer | Q11 W* | 18 |

Q11 is starred because All Wales turns the tipping stop off (`model/board/boards/wales/board.yaml` `stops.tipping`): nobody ever saw "slipping", and "on the rise" appears only as an end chapter or a coin line. Q4 is half for 5 of 8: the dots on lines are not named where they move.

## The difference test

| Persona | Endings | Lowest in 2050 | Lines true |
|---|---|---|---|
| paradox | The joined-up country, The green hills | Newport, Bridgend | 3 |
| student | The workshop, The city and its bedrooms | Vale of Glamorgan, Blaenau Gwent | 3 |
| bangor | Two countries, The gamble | Bridgend, Vale of Glamorgan | 3 (North West +1.0 then -0.4; won 4 then 1; A cluster that roots in Bethesda, then jobs lost in Ebbw Vale) |
| cymraeg | Y ddinas a'i llofftydd, Y gambl | Merthyr Tudful, Blaenau Gwent | 3 (the promise is on the board; "the north started stronger" is not, but the line stands on the promise) |
| economist | The warm country twice | Vale of Glamorgan, Bridgend | 2 ("two keystones and no visits": the board shows one keystone, Heat and homes for all, in both) |
| pupil | The warm country, The green hills | Denbighshire, Neath Port Talbot | 3 |
| powys | The warm country, The gamble | Denbighshire, Blaenau Gwent | 3 |
| reviewer | The comeback, The warm country | Blaenau Gwent, Denbighshire | 3 |

## Must fix (contradictions, bugs, broken trust, stopped play)

1. **The visit's Choose button is below the fold.** 6 of 8 (student `g1-11.png`, `g1-12.png`; bangor `g1-57.png`; economist `g1-visit2.png`; pupil `g1-visit2.png` "Pick one first."; powys `g1-11.png`, `g1-11b.png`; reviewer `g1-12.png`, `g1-13.png`, "about a minute while I hunted"). At 1440x900 "Choose: Workspace for firms" sits under the time line, and the outline says "choose one" while the button that confirms is out of sight. Keep the confirm in view (sticky foot) and move the outline to it once an option is picked. `src/board/ui/place/LightPlace.tsx`, `Threads.tsx`, `Rhondda.tsx`, `src/board/ui/clock/waiting.ts`.
2. **Play does nothing while a sheet holds the clock.** 3 of 8 stuck 30 to 35 s (paradox `g2-09.png`, bangor `g1-10.png`, powys `g1-14.png`, `g1-15.png`: "Waiting while the build menu is open. Close it and time runs on."). Paradox also saw "Waiting for you: press Play" while the guide covered the council he was told to click (`g1-07.png`, three times). Make Play close the sheet and run, and never point at Play while the guide is up. `src/board/ui/clock/waiting.ts`, `session.ts`, `Guide.tsx`, `BuildMenu.tsx`.
3. **The laws sheet traps the player.** 3 of 8 (paradox `g1-58.png`, pupil `g1-law2.png`: close X scrolls away, "Waiting while the laws are open"; reviewer `g2-08.png`, `g2-09.png`: Pass has no confirm or undo and cost 5 councils and the 2034 election). Pin Close in the sheet head and add one confirm line with the after count. `src/board/ui/LawsSheet.tsx`.
4. **"Pick a deal first" outlines the wrong thing.** 4 of 8 (paradox `g2-16.png`, student `g2-06.png`, bangor `g1-38.png`, powys `g1-51.png`, `g2-05.png`). After a lost election Carry on is greyed and the deals sit beside long text. The outline should go on the deals ("choose one"), not Carry on. `src/board/ui/clock/waiting.ts`, `DealChoice.tsx`, `Election.tsx`.
5. **"Waiting for you" tab covers card text.** 5 of 8 (bangor `g1-27.png`, `g1-62.png`; economist `g1-p5.png`; reviewer `g1-24.png`, `g1-28.png`; powys `g1-42.png`, over the choices; cymraeg `g1-29.png`, mid-fade). Bangor also: WELL and OK stamps over the line below (`g1-15.png`, `g1-58.png`). `src/board/ui/clock/NeedsYou.tsx`, `clock/needs.css`, `src/board/ui/styles/cards.css`.
6. **The top strip cuts its own words.** 5 of 8: "Life in the regi...", "This counts 0.2 still to c...", "Up 0.5 since ..." (student `g2-07.png`, `g1-44.png`; bangor `g1-44.png`; economist `g1-s41.png`, `g2-el42.png`; powys `g1-30.png`; cymraeg "Bywyd yn y r..."). `src/board/ui/TopStrip.tsx`, `src/board/ui/styles/frame.css`.
7. **The letter is not from "a young person".** 4 of 8 (student, bangor, economist, pupil): a tutor, grandmother, carer, shop owner, heating engineer, pensioner, farmer. The home page promises "In 2050 a young person writes to tell you how you did" (`model/i18n/en/shell.json` `title.hook`, `play.json` `title.line2`, and the Welsh). Say "someone who lives there" or give each ending a young voice. `model/board/letters.yaml` if the latter.
8. **The headline does not answer play, so winners are told they failed.** 8 of 8 felt doomed; paradox "flat at 47.5 after about 25 builds", pupil "sat at about 49 whatever I built", reviewer "agency felt thin" (his top-10 blocker), bangor "won four elections yet left Wales 3.4 points worse" (`g1-71.png`), paradox the same (`game1-end-full.png`). Every person ended within 47.8 -3.7 to +5.8, while the bots' good play gains 8 to 15. Either the levers the bots use (concentrate, reach a keystone early) are not legible, or the All Wales wear (E3) and the passed-over loss (P3) eat a person's builds. Check a hand-played careful game against Skilled in `scripts/board-balance.ts`; show "against doing nothing" beside Left for 2050 in play. `model/board/boards/wales/board.yaml` `rules`, `src/board/ui/TopStrip.tsx`.
9. **Backing slides early with no warning that lands.** 6 of 8 (paradox `g2-03.png` 21 to 14 in a year; student `g1-03.png`; cymraeg `g1-20.png` 18 to 15 in 2027; pupil `g1-y12.png`, `g1-y6.png`; economist `g2-p1.png` 5 of 22 two years in; bangor 18 to 8 and a lost 2030, `g1-38.png`). The start's nudge fades (P2) and passed over (P3) bites from 2029 on 22 councils with 12 coins. Say so on the first fall, not only in Why?. `model/board/rules/people.yaml` P2, P3, `src/board/ui/clock/runup.ts`, `TargetsCard.tsx`.
10. **A doubled name.** 2 of 8: "Frequent trains on a line on the line from Bridgend" (paradox `g1-53.png`; bangor `g1-33.png`, Anglesey to Gwynedd). `model/board/boards/wales/words.yaml` name against `boardclock.json` `tier.builtOn`.
11. **The map is cropped again** (round 3 must-fix 13 came back). 2 of 8 (paradox `g1-22.png` mid-zoom; student `g2-03.png`, `g2-05.png` squashed). Paradox: the page also scrolls under the wheel and shifts 14 to 34 px (`g1-29.png`, `g1-72.png`). `src/map/PaperMap.ts`, `src/board/ui/MapStage.tsx`, `src/board/ui/styles/frame.css`.
12. **End and term text that contradict the board.** Reviewer `game1-end-s3.png`, `game1-end-s5.png`: The comeback says "The places furthest behind are better off" and "The gap between places has closed" beside Blaenau Gwent 3.7 to 3.6 and a verdict of "a little worse" (`lowest_three` is the mean of three; name the councils). Pupil `g1-L2-elec.png`: one term card lists "Cardiff: Climate +2.8" and "Cardiff: Climate -2.1", both credited to Heat and homes for all. Economist: "Work and pay is already good in Wrexham" while "Wrexham is asking for Work and pay" at 4.4. `model/board/endings.yaml` `comeback`, `src/board/engine/endings.ts`, `src/board/ui/Election.tsx`, `TermReport.tsx`, `board.json` `build.preview_need_less`, `src/board/engine/preview.ts`.
13. **The rule book is the old game's.** Economist `g2-rulebook.png`: "turns" and "seven goals" against seasons and six scores; "How the result is worked out" shows no working (`game1-end-8-method.png`). `model/i18n/en/book.json`, the board's rule book link, `src/board/ui/end/`.

## Should fix

1. **"rule V1" in the visit result.** 6 of 8 (student `g1-13.png`, pupil `g1-visit4.png`, powys `g1-12.png`, reviewer `g1-14.png`, paradox `g1-21.png`, cymraeg "rheol V1"). `model/i18n/{en,cy}/boardend.json` `visit.strength`, `visit.strength.same`.
2. **Coins pile up.** 8 of 8 hit the cap or left 13 to 19 idle; on All Wales the purse card is off and "Purse nearly full" is ticker only (pupil `g2-L1-elec.png`, student `g1-46.png`). `boards/wales/board.yaml` `stops.purse_full`.
3. **Space and the guide.** 3 of 8: the first Space did nothing because the tip had focus (paradox, reviewer `g1-02.png`, the tip covers Pause); student's Space started time though the setup says "Pause it any time" (`g1-01.png`). Pupil: the tour vanished after one click. `src/board/ui/clock/keys.ts`, `Guide.tsx`.
4. **Two figures per council.** 3 of 8: "4.3 out of 10 backs you, 5.3" (economist `g1-el38.png`, powys `g1-17.png`, reviewer `g1-40.png`); "Work and pay about 1 out of 10" beside "4 out of 10" (powys `g1-34.png`). Label each figure where it sits. `RegionPanel.tsx`, `GroupStrip.tsx`.
5. **The promise falls due unseen.** Cymraeg `g1-end-0.png` (broke it, lost support), economist `g1-s41.png`. Show progress on the top strip. `TopStrip.tsx`.
6. **Visits hide the risk, then punish.** Student `g1-19.png`, `g1-20.png`: "You will see when you choose", then Newport went badly. Say the risk level before the choice. `src/board/ui/place/`.
7. **Small faults.** Called off card dated Autumn shown in Winter (bangor `g1-49.png`); fresh-start text after the first build (reviewer `g1-10.png`); "Winter 2026" tabs pile up (pupil); a stale Rhondda card behind the visit (economist `g1-visit.png`); Carry on needs two clicks (economist `g1-p3.png`); locked starters look clickable (powys `g1-22.png`); "Back to the board" (pupil `g1-visit4.png`); won at 71 in 100 but not well, with the group rule unsaid on the card (reviewer `g2-07.png`); 14 of 22 rows with no scroll hint (reviewer); advice that names a different build from what the council asks (paradox `g1-65.png`, round 3 still open).
8. **The clock still rushes at Fast.** 5 of 8; a year in 6 s (powys, reviewer). Luke chose Fast; keep it, but start each game paused until the first build (economist and paradox saw game 1 run before they read).
9. **Welsh for the fluent reviewer** (cymraeg): "Yfory" on the title time line came back (`home-cy.png`); "Bylchwr"; "Mae lle yn gofyn i chi ymweld" (`g1-11.png`); "i ffordd niwed" (`g1-34.png`); "ei gryfder" for ysgol, "ei chryfder" (`g1-18.png`); "Cost: 2 ddarn arian"; "Ar ei ben ei hun mae'r dewis hwn yn mynd yn iawn"; "hanner traul y blynyddoedd" (`g2-08.png`); "ym Mhil" in the sign-off beside "Pill" in the date line (`game2-end-*.png`, came back); "Daeth Trenau aml" (capital); judge's own: "gyda Abertawe" should be "ag Abertawe" or "gydag Abertawe" (`game1-end-*.png`).

## Against round 3

| Mark | Round 3 | Round 4 |
|---|---|---|
| Fun median (g1, g2) | 7, 7 | 6.5, 6 |
| Clarity median | 6, 6 | 6, 6 |
| Play again median | 7, 7 | 6, 6 |
| Comprehension | 15.5 to 17 of 17, pass | 15.5 to 19 of 19, Q11 fails |
| Three true differences | 3 of 8 | 7 of 8, pass |
| The map | 8 of 8, 2 name bars | 8 of 8 name the panel, none the map, 2 the bars |
| Sources | 7 of 8 | 7 of 8 |
| Rushed | 7 | 5 |
| Retell | 8 of 8 | 8 of 8 |
| Doomed | 5 of 8 | 8 of 8 |
| Losing game | Pass | Fail (student 6) |

**Really gone:** deals judged broken after building what they asked (every deal on the eight boards reads right, with its years); the law preview count (reviewer's "9 of 22 now, 14 after" is the repeal preview and is true); Why? empty about backing (now it names "People expect a little more after each election" and "What holds it under 5", a best moment for three); the white bar on warning cards; the river and gamble contradictions; placeholder sources; rule book Back; same deal again; won and won well now carry the people share.

**Changed shape:** "backing stuck under 5" became "the headline does not move", so doomed went from 5 to 8. The election run-up card exists (`runup.ts`) but did not land for bangor. The needs-you outline works, but it often points at something off screen or at a button that cannot act yet.

**Came back:** map crop (round 3 must-fix 13); cards and tags over text (must-fix 11, now the "Waiting for you" tab); coins piling up; "Yfory" and Pil/Pill in Welsh; the clock rushing.

**Luke's notes as a newcomer meets them.** 1 Life in the region: fixed in meaning (8 of 8 got Q12), but its chip is cut to "Life in the regi..." for 5 of 8. 2 hatching: no complaint, fixed. 3 protection: fixed, "Called off ... stopped by what you built" was a best moment for paradox, student, pupil and powys. 4 visits repeat: fixed, but the Choose button is now the worst stall. **5 same same but different: not fixed as a person meets it**; endings differ, yet every person's result sat within a few points of 47.8, and the careless student scored 49.9 against her careful 50.3. 6 home page timeline: fixed (only the Welsh "Yfory" label). 7 visit map icons: fixed (the Rhondda tip picker was a best moment). 8 colour the data: no complaint, fixed. 9 which game is which: mostly fixed; pupil was "slightly" confused by two games on one page.

## Fixed after round 4 (29 November 2026)

Fixed in four parts, joined by the coordinator. Numbering is this report's must fix (MF) and should fix (SF) lists.

- MF1, visit Choose off screen: fixed. Choose and Leave sit in a sticky foot on every visit sheet (place/ChooseFoot.tsx); the waiting outline sits on the choices until one is picked, then on Choose.
- MF2, Play dead while a sheet holds the clock: fixed. Play and Space close the sheet and run (clock/play.ts); no outline on Play while a guide note shows.
- MF3, laws sheet: fixed. Its head with Close is sticky; Pass and Repeal ask once, with the backing before and after.
- MF4, deal outline on a greyed Carry on: fixed. No greyed Carry on; the foot points back to the deals, then one Carry on.
- MF5, tab and stamps over card text: fixed. Cards leave room for the tab, the ring sits outside its target, the stamp has room for its turn.
- MF6, top strip cut off: fixed. Strip lines wrap; nothing cut at 1280 or 1440, English or Welsh.
- MF7, "a young person writes": fixed. The home page now says someone who lives there writes.
- MF8, the headline is flat for people: fixed by framing, measured first. A careful human-style bot (80 games) reaches "a little better" in middling futures (two builds a year in one branch: +9 to +14), so no rule numbers moved. The strip shows "+n against doing nothing" in play, and the end line names a hard future and credits the gap ("A hard 24 years. You left Wales a little worse than 2026, but about 9.9 points better than doing nothing would have").
- MF9, backing slides with no warning: fixed. The backers chip says why on the first fall, before the first election.
- MF10, "on a line on the line": fixed (All Wales words).
- MF11, map cropped mid zoom and page scroll: fixed. The zoom eases under the last frame; the board cannot scroll under the wheel. The 14 to 34 px shift was not reproduced.
- MF12, text that contradicts the board: fixed. The comeback needs the place furthest behind to move the same way; term lines are one per cause; "already good" never names a measure the council asks for.
- MF13, rule book words and the result working: fixed. The top bar's rule book opens on the map game; the end screen shows both sums and the band lines.
- SF1 "rule V1" jargon: removed. SF2 coins piling up: the purse-full stop is on for All Wales. SF4 two figures per council: labelled "scores" and "backing". SF6 visit odds: each light place option says how it can go before you choose. SF7: the fresh-start note names its council.
- Left: the South East's name doubling in one line, "here" for the far end of a line in the build menu, Fast still rushing some players (a taste call for Luke), and the Welsh list (needs the fluent reviewer).

One accident in this round: boardui.json was overwritten mid-round with an old copy (it undid Luke's note 1). The coordinator rebuilt it from the committed version plus the parts' new and changed keys.

## Recheck after the fixes

*29 November 2026, live build. Two fresh players on All Wales at Fast: teacher (Carmarthen geography teacher, played to 2050) and gamer (impatient 24 year old, stopped at Spring 2038, year 12 of 24). Screenshots in the session scratchpad `recheck4/teacher/` and `recheck4/gamer/`; the judge looked at every shot cited below and read the code named. Caveat: both let a script run stretches of the game (teacher's `e-*` run to 2038, gamer's `loop*` shots), so purse and wait evidence from those stretches is thin.*

**Verdict: the clock fixes landed; the game still does not show a newcomer how to win an election.** Nobody stalled on a hidden button, a dead Play or a greyed Carry on. Both lost two elections (teacher 2038 and 2042, gamer 2030 and 2034) without knowing why, and both sat on a full purse.

### The must-fix list

| MF | Verdict | Evidence |
|---|---|---|
| 1 Visit Choose off screen | FIXED | 6 visits between them; Choose and Leave always in view (teacher `13-visit.png`, `44-visit.png`; gamer `16-state.png`, outline moves to "Choose: Homes for local rent" once picked). The list above it is now the clipped part (new 4). |
| 2 Play dead with a sheet open | FIXED | Play and Space close the build menu or laws and run (teacher `12-space.png`, `38-laws-play.png`; gamer `23-play-withsheet.png`). The guide's "Time is running" note points at Pause, not a waiting Play (`18-play.png`). |
| 3 Laws sheet traps | FIXED for Close, NOT SEEN for the confirm | Close sits in the head (`37-law.png`, `47-law.png`). Nobody passed a law, so the ask-once line was never met. The preview now contradicts itself (new 3). |
| 4 Deal outline on greyed Carry on | FIXED | The outline sits on the two deals, the foot says "Pick a deal first." (teacher `e-end.png`, `i-end.png`; gamer `stuck.png`). Both picked without a stall. |
| 5 Tab over card text | FIXED | The tab sits above the options box (gamer `30-laws.png`, "tight" but not covering). |
| 6 Top strip cut off | FIXED | Every strip in both sets wraps whole, including "+n against doing nothing". |
| 7 "A young person writes" | FIXED | Home page: "someone who lives there writes" (gamer `01-start.png`). |
| 8 Headline flat for people | FIXED as framing, the gap remains | Strip and end show the gap (teacher `64-final.png`: 51.0, +3.2 on 2026, +6.8 against doing nothing, "a little better"). Gamer +2.7 at year 12. Neither said doomed, but no person passed +7 again. |
| 9 Backing slides unwarned | FIXED before 2030, STILL OFF after | Gamer `22-spree.png`: "15, 3 fewer: the start's goodwill fades". It says why, not what to do, and it stops after the first election (`src/board/ui/clock/headway.ts` `backingFall` returns null once a record exists), so the 2034 to 2042 falls had no note. Gamer: "building lots did not stop backing falling from 18 to 9". |
| 10 "on a line on the line" | NOT SEEN | |
| 11 Map crop and scroll | NOT SEEN | No crop or shift reported; shots look whole. |
| 12 Text that contradicts the board | NOT SEEN for the cases listed | A new one in the laws preview (new 3). |
| 13 Rule book and result working | Half seen | End shows both sums (`64-final.png`). Nobody opened the rule book. |

Should fix 2 (coins piling up) is **STILL OFF**: "the purse-full stop is on for All Wales" is not in the data. `model/board/game.yaml` has `purse_full: { on: false }`, `model/board/boards/wales/board.yaml` `stops` does not override it, and its comment still says a full purse does not stop the clock. Both players reached 24 of 24 (teacher `e-end.png`, `63-end.png`; gamer `26-deal.png`) and met it only as a ticker line.

### New blockers for a newcomer, worst first

1. **Lost elections with no lever in sight.** The term card lists "To win, bring these councils round" but never says what to build there; the build that would do it ("Build Buses that meet the trains here: backing +0.6 once it works") lives only in that council's panel. The gamer built five projects in Merthyr Tydfil, which already backed him, and lost 2030 and 2034. Put the one build per target council on the election card and in the backers note, and keep the note past 2030. `src/board/ui/TargetsCard.tsx` (reuse `backingHolds.ts`), `src/board/ui/clock/headway.ts`, `src/board/ui/TopStrip.tsx`.
2. **Councils settle at "4.9, needs 0.1 more" for years.** Not a fluke: moods relax to `base + pull * s` with base = P2 `start` 5 = P4 `backs_at` 5 (`src/board/engine/people-moods.ts` `moveMoods`), and people expect a little more each term (P1), so an untouched council rests just under the line. The screen floors backing (`src/board/ui/words.ts` `backingShown`) and ceils the gap (`TargetsCard.tsx` `gapShown`), so a council at 4.97 and one at 4.91 read the same and never seem to move (teacher `i-end.png`, five councils at 4.9; gamer `26-deal.png`, `stuck.png`). Say "just under 5, one working project there tips it" and name the project; whether the resting point should sit on the line is a rules call for Luke (`model/board/rules/people.yaml` P1, P2).
3. **The laws preview contradicts itself.** "Councils that back you: 12 of 22 now, 12 after" above "you would win today, and you would lose after this change" (teacher `37-law.png`, `47-law.png`): the count holds while a big South East council swaps for a small Mid one, so the people share falls. Add the people share now and after to the line. `model/i18n/{en,cy}/boardui.json` `laws.backers`, `laws.result`, `laws.ask.*`; `src/board/ui/LawsSheet.tsx`.
4. **The visit's options are clipped with no sign of more.** At 1440x900 the list box ends mid card; the third option is half shown (`44-visit.png`, gamer `16-state.png`) or wholly hidden with nothing to say it exists (teacher `13-visit.png`, Ebbw Vale shows two of three). The outline picture and an empty strip right of the sheet take the room. Let the list grow into the sheet, or fade its foot with a "1 more below" line. `src/board/ui/place/place.css`, `LightPlace.tsx`.
5. **The full purse.** As above: turn on `stops.purse_full` for All Wales in `model/board/boards/wales/board.yaml` (and fix its comment), so the once-a-game card in `src/board/ui/clock/session.ts` `purseOnce` can fire.
6. **Things over the map.** Guide notes cover the colour key (`18-play.png`, gamer `18-board.png`) and Anglesey and Bangor (`04-g2.png`); event cards and the term card cut map callouts ("Buying rush up th", gamer `26-deal.png`, `12-running.png`). `src/board/ui/Guide.tsx`, `src/board/ui/styles/cards.css`.
7. **The build menu is a wall** of about 28 cards; the gamer took about 3 actions to learn "card, then Build it" (`09-build.png`). `src/board/ui/BuildMenu.tsx`.
8. **The end never says what you did best.** Teacher: it lists kept deals and called-off trouble but gives no per-area credit up front (`64-final.png`). `src/board/ui/end/`.

### Scores

| Player | Fun | Clarity | Play again |
|---|---|---|---|
| teacher (to 2050, 51.0, +6.8) | 6 | 6 | 7 |
| gamer (to 2038, 49.3, +2.7) | 6 | 5 | 6 |

Both below the bars (fun 8, clarity 7, play again 8). Both name a next try: the teacher to concentrate builds, the gamer "to figure out the election logic". Best moments: building then seeing the numbers move, and the visits.

## Check to 2034 after the fun and win rounds

*Parent, student, farmer: live build, All Wales, Fast, to 2034. Shots in the scratchpad `check2034/`.*

**Verdict: a clear step up, one hole left.** The one loss came from a rule the screen never showed.

- **Doomed:** 1 of 3 at the end (parent), against 8 of 8. Farmer had a spell in 2031 to 2032 (`s45`) and recovered.
- **Waits:** each 1 to 3 actions, the red label naming the button, against 15 s to a minute. Causes: Start time, card Carry on, own Space pause kept after a card (farmer `s31`), law confirm below the fold (`s34`).
- **Elections:** 5 of 6 won; 2030 understood by all. 2034: student partly, farmer not the dip, parent not at all: 17 councils and "would win well" in Summer 2033 (`P/55`), 12 and South West 0 of 4 a year later (`P/62`, `P/63`).
- **Scores** (fun, clarity, play again): parent 7/6/7, student 7/5/6, farmer 7/6/7. Medians 7, 6, 7 against 6 to 6.5, 5 to 6, 6 to 7. Still under the bars.

### What still blocks a newcomer, worst first

1. **Passed over lands in the election year, unseen.** Rule P3 starts at 2026 + 8 = 2034; councils resting just over 5 with nothing built near tip under. The timeline marker is held now, so cannot see it, and after 2030 the chip blames "people expect more" even when P3 is the cause. `src/board/ui/TopStrip.tsx` `fallWords` (use `fallPassed`), a warning a year ahead naming the councils (`src/board/ui/clock/headway.ts`), why backers fell on `src/board/ui/Election.tsx`. The year is Luke's call (`model/board/rules/people.yaml` P3).
2. **Coins idle on Fast.** All three sat on 12 to 20. The purse-full stop is still off (`model/board/game.yaml`, not overridden in `model/board/boards/wales/board.yaml` `stops`).
3. **The term card hides its choices.** Carry on is outlined while two free law changes wait; the student skipped them (`046`). "To win" sits under "More below" (`P/63`, `s59`). `src/board/ui/clock/waiting.ts`, `src/board/ui/Election.tsx`.
4. **Click targets move.** The All Wales list re-sorts as time runs (`070`: Flintshire gave Powys); the map re-zooms on each click (`s48`, `s50`). `src/board/ui/RegionPanel.tsx`, `src/board/ui/MapStage.tsx`.
5. **Small contradictions.** Flintshire lacks the `coast` flag, so Wetlands says "Needs a coast here" beside the Dee estuary (`P/60`, `model/authorities.yaml`); "turns a corner" heads a lost term (`P/63`, `model/board/story.yaml`, `TermReport.tsx`); "needs 0.1 more" once met (`s52`, `s53`, `gapShown` in `TargetsCard.tsx`).

## Final check after the clear round

*Parent, student, farmer: live build, All Wales, Fast, to 2034. Shots in the scratchpad `checkfinal/` (parent's in tool results).*

**Verdict: the elections now read; the waits do not. Medians did not move.**

- **Doomed:** 1 of 3 (student), as before. He blamed his own idle coins (22 to 24 for years: `28-spent`, `43-spent2`, `55-s34`).
- **Waits:** 1 to 2 actions each, bar one. Causes: the red outline and "choose one" show before the event card paints (parent `1795956186566`, student `17-play1`), with about 1 s lag on panels; "Choose your law change" closed the card without opening Laws (parent `1795956150864`); a South East "Waiting" chip stood about 25 actions with nothing to answer (farmer `36-law` to `58-pre34`).
- **Elections:** 5 of 6 won. All understood 2030. In 2034 parent and student understood (the card names the passed-over councils, `55-s34`); the farmer half: Denbighshire "passed over, with nothing built in or near it" while his Station quarter was under way (`63-den3`, `67-run13`). His law preview mismatch is not a bug: the after rows add to 18 (`37-law2`).
- **Scores** (fun, clarity, play again): parent 8/6/8, student 6/5/7, farmer 7/6/7. Medians 7, 6, 7, unchanged. Only the parent reached the fun and play again bars; nobody reached clarity.

### What still blocks a newcomer, worst first

1. **Passed over: late warning, wrong advice.** It comes in 2033 and says "Build in or next to them", but a start only stops the slide; the lost backing stays until the build works (2036). Warn on the 2030 card, say so, and drop "nothing built" once one has started. `model/i18n/{en,cy}/boardclock.json` `backers.passedSoon`, `lost.passed`; `src/board/ui/clock/headway.ts` `lostCause`; `src/board/ui/Election.tsx`.
2. **The outline arrives before its card.** Draw label and outline only once `findTarget` finds the card, then profile the step render for the lag. `src/board/ui/clock/NeedsYou.tsx`, `src/board/ui/BoardScreen.tsx`.
3. **Group chips say Waiting when nothing holds the clock.** `waitingCouncils` counts every pending visit and deal; mark only what `waitingOn` names. `src/board/ui/groups.ts`.
4. **Clicks miss.** The top strip grows as lines wrap, moving the stage about 12 px (map top 73 px in `17-play1`, 85 px in `27-state`); a second click on an open ticket closes it; nothing confirms a build. `src/board/ui/styles/strip.css`, `src/board/ui/BuildTicket.tsx`, `src/board/ui/BuildMenu.tsx`.
5. **The result card contradicts itself.** "You lost the 2034 election" under "A promise kept" (`55-s34`), like "turns a corner" last time; "To win" sits under "More below". `model/board/story.yaml`, `src/board/ui/TermReport.tsx`, `src/board/ui/Election.tsx`.

## Recheck after the hour round

*Parent, student, farmer: live build, All Wales, Fast, to 2034. Shots in the scratchpad `checkhour/`.*

**Verdict: nobody doomed, every election won and read; scores flat.**

- **Doomed:** 0 of 3 (was 1). All three dipped 18 to 15 councils by 2027 (farmer `16-r2`, parent `014`, student `12`) and recovered.
- **Waits:** none past 3 actions. Causes: the red Start time label while the first build menu says "build any time" (farmer `06`, student `06`); an event card over the 2034 election card (farmer `47`); the map hover label painted over a card's options (student `14`); time left paused on Laws after a law change (student `35` to `38`).
- **Elections:** 6 of 6 won, all understood. The card names the councils and the build that tips each (student `56`, farmer `48`).
- **Scores** (fun, clarity, play again): parent 7/7/7, student 7/6/7, farmer 7/6/7. Medians 7, 6, 7, unchanged; best 7, 7, 7 against 8, 6, 8. The parent is the first to reach the clarity bar; nobody reached fun or play again.

### What still blocks a newcomer, worst first

1. **Why backing fell is hover only.** The fall line lives only in the backers chip's tooltip, so the 2027 drop reads as unexplained (farmer: "never told why"). Show it under the chip and name the councils. `src/board/ui/TopStrip.tsx` (`fallWords`), `src/board/ui/clock/headway.ts` `backingFall`.
2. **Laws flip councils unseen.** The preview counts by region; passing the local homes rule showed "South East: 8 now, 8 after" while Newport fell from 5.5 to just under 5 (student `35`, `37`). Name who goes and comes. `src/board/ui/LawsSheet.tsx`, `boardui.json` `laws.group`.
3. **Coins still idle.** All three held 18 to 20 of 24 under "Purse nearly full" and each named spending sooner as their next try. The purse stop fires once a game. Pace is Luke's call: `model/board/boards/wales/board.yaml` `stops`, `src/board/ui/nextWords.ts` `IDLE_SHARE`.
4. **Cards stack wrong.** Event cards (`.bw-respond`, z 23) sit over the term card (z 22), and the map hover label shows through. `src/board/ui/styles/cards.css`, `term.css`, `src/board/ui/MapStage.tsx` (hide `bw-maptip` under a card).
5. **The Next line goes stale.** `behindCouncil` ranks by scores only, so it said "Build in Blaenau Gwent" two years after a working build there (parent `021`). Skip councils with a build under way or just working. `src/board/ui/nextWords.ts`.

## Fixed after the recheck (plateau round, 29 November 2026)

- Why backing fell: a note under the backers chip names the councils that went and why, for a year (TopStrip.tsx, clock/headway.ts).
- Laws: the preview names every council that would stop or start backing you (lawCost.ts flipWords, LawsSheet.tsx).
- Idle coins: the idle share is 0.4, the purse card re-arms after a spend, and the Next line skips councils with a build under way or just working (nextWords.ts, clock/session.ts).
- Cards: the election card comes first in the lane and sits over event cards; the map tip hides under a card; a waiting law change is the stamped button (BoardScreen.tsx, cards.css, term.css).
- First minute: no outline while the guide walks the first build or a note is up (Guide.tsx guideNow).
- Fun (Fable's read: fun follows how often the praised moments come, not the stakes): six place visits a game in place of four (Luke's call, 29 November), offered from 2027. Trouble every year on All Wales (E1 grown_gap_years 1) was tried and dropped: it broke the e2e helper that looks for a won 2030 and fails 2 of Luke's note 5 balance marks. Fable's measurement (docs/design/event-pace.md) found no E1 setting that passes every mark; the nearest is grown_gap_years 3 with grown_at_once 2. Not yet rechecked by fresh players.
