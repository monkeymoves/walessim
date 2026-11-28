# Luke's notes from playing

Things Luke noticed while playing the live game. The next fix round reads this file, fixes each open item, and marks it done with the commit.

## Open

### 1. "Life in your years" is not understood (28 Nov 2026)
Screen: the top bar of the board, "46 Life in your years, out of 100, so far".
Luke: "i still dont get it? is the player 46? ... my users will also be confused".
What it is: how good life is across the region right now (each council's six measures, weighted by people, with extra weight on the councils furthest behind), averaged over the years played so far. It does not decide the result (Left for 2050 does). It picks the ending letter.
Problems found:
- The label reads like a score for the player, not for the region.
- It starts at 46 next to 45.3 for Left for 2050 with no reason given.
- The tooltip says "People judge you on this at elections", but elections read each council's own backing, not this number.
Fix direction: a label and tooltip that say it is the region's life today, averaged over your years; say why it differs from Left for 2050; drop or correct the election line. Consider whether the chip is needed in the top bar at all.

### 3. Protection "does nothing": the event lands straight after you pay for it (28 Nov 2026)
Luke: "i take a preventative action, e.g. make tips safe, or pay for social homes, and then the problem happens anyway? straight away".
Causes in the engine (checked 28 Nov):
- A warning comes about a year ahead for grown events (`grown_warn_years`), a year and a half for outside ones (`warn_years`). Protective projects take 2 to 3 years to build (`coal-tips-safe` 2, `social-homes` 3). Building after the warning can never be ready in time.
- Protection only counts once the project is working (`countProjects` status defaults to "working", `preparedHere` also needs "working"). A project still being built protects nothing.
- Once warned, an event lands without rechecking its trigger (`landEvents` in src/board/engine/events.ts). For a grown event like `tip-moves`, whose trigger says "no working coal-tips-safe here", a project finished in time still does not call it off.
- Protection is per council (`where: here`). Making tips safe in one council does not cover a slip in the next.
- The `tip-moves` response "Make the worst tips safe now" is offered after the slip, which reads as if the earlier spend should have worked.
Luke's decision (28 Nov): "Yes, cancel it". A protection working at the council when the event is due cancels it outright, not just shrinks it. Rerun the balance check after, since games get a little easier.
Fix direction:
- At landing, recheck a grown event's trigger; if a working project now stops it, call it off and show a "your project stopped it" card.
- When the player starts a project that a live warning names, say plainly before they pay whether it will be ready in time and which council it covers.
- Reword the response so it reads as clean-up, not prevention.
Applies to every board, so fix in the shared engine and events data.

### 4. Place visits repeat and do not say how they went (28 Nov 2026)
Luke: "when you zoom to a place it makes you visit more than once, seems confusing, often no clue success or not, and sometimes makes you do the same thing twice, we should visit 4 different areas i think".
Causes (checked 28 Nov):
- A visit is offered every time its project is built (src/board/engine/actions.ts) or its event lands (`landEvents` in events.ts), with no limit per place, so the same place and the same puzzle come back.
- The South East board has only 3 places in play (the Rhondda, Ebbw Vale, the Gwent Levels). All Wales has 7.
- The result of a visit (its grade and what it did to the project and backing) is not shown clearly.
Fix direction (Luke: "visit 4 different areas"):
- Each place is visited at most once a game. Once visited, it is never offered again.
- A game offers up to 4 visits, each to a different place. On All Wales, offers come only from places not yet visited.
- The South East needs a fourth place in play: research one in a South East council (sourced facts only, written up in docs/research/ like v3-places.md) and add it as data.
- After a visit, one clear result: how it went (well, adequately, poorly), what it changed (the project's strength there, backing in that council), and why.

### 5. Results feel "same same but different": too little range (28 Nov 2026)
Luke: "i think we need more extreme wins and losses maybe? all seems same same but different?"
What the bots show (docs/design/board-balance-log.md, latest runs; the 2026 start scores about 45):
- Doing nothing (autopilot) still ends a little better: about 46 to 48. Neglect never costs much.
- Every strategy ends between about 46 and 76. Almost every game lands "a little better" to "better".
- Luck barely moves a game: the same bot's 10th to 90th spread is often under 1 point (autopilot on All Wales 47.3 to 48.1), so a hard future and a kind one feel the same.
- Weak play mostly ends in the same ending (comeback).
Proposed targets (result less 2026, in points out of 100; all game rules, to tune):
- Doing nothing: about -6, down to about -12 in a hard future, near level in a kind one.
- Scattered or careless play: about level, down to about -8 in a hard future.
- Good play: +8 to +15. Best play in a kind future: +20 or more, rare.
- The same play in a hard and a kind future differs by 8 to 12 points (keep the "luck does not decide" mark at 12 or under).
- The extremes get their own endings and letters (a collapse and a triumph), so they feel different, not just bigger numbers.
Luke's decision (28 Nov): "Yes, use them" (the targets above).
Do this as its own balance round AFTER items 1 to 4, since the cancel rule (item 3) moves balance too.

### 2. Hatching on the "What you can build" sheet is hard to read (28 Nov 2026)
Screen: "See the four branches" sheet. The coloured branch cards (shut steps, keystone, after the keystone) carry diagonal hatching behind body text.
Fix direction: keep hatching off text. Use a plain tint behind text and keep the hatch only as a narrow edge strip or on the icon area, the same way `.bw-fixture::before` does. Check contrast of the small orange "Opens when" lines on the tinted cards.
