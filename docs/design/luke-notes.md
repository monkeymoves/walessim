# Luke's notes from playing

Things Luke noticed while playing the live game. The next fix round reads this file, fixes each open item, and marks it done with the commit.

## Open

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

## Done

Fixed in the round of 28 November 2026 (commit df08b82).

- **1. "Life in your years" is not understood.** The chip is now "Life in the region", out of 100, average so far; its tip says it scores the region, not you, why it differs from Left for 2050 (which decides your result), and the election line is gone. The end verdict takes the same name from one key.
- **2. Hatching on the "What you can build" sheet.** Branch cards are a plain tint with the hatch only as a strip down the left edge; warn words on a ticket use the deeper `--warn-on-stock` token (5.8:1 or better); a disabled button's hatch is an edge strip too. hatch.test.ts fails any new hatch behind words.
- **3. Protection "does nothing".** A protection working in a council when the event is due now calls it off there (no halving); a grown event is checked again when due. The build card says before you pay whether it is in time and which councils it covers; a "Called off" clock stop, tab and slip, a hollow pip on the time line, a "Trouble called off" row on the end record and the book say what was stopped and by what. Responses read as clean-up. ADR 0011.
- **4. Place visits repeat.** Each place is visited once a game, four visits a game at most, offers stay open, and a fourth South East place (the Usk valley) is in play. A result card says how it went, why, and what changed (the project's strength and backing there). All Wales now stops the clock for a visit.

Fixed in the first-impressions round of 29 November 2026 (not yet committed).

- **6. The home page hides its own timeline.** The title, map, time strip and credits sit in one grid, so nothing covers the strip at 1280x800, 1440x900, 1920x1080 or on a phone; the title also loads in about half the time (ADR 0012).
- **7. Place visit maps: icons too small to tell apart.** Every mark keeps clear of names and other marks by one rule (src/map/clearSpots.ts, ADR 0013), tip marks are 24 px discs with leader lines, both games' place maps have a key, and names the frame would cut are dropped.
- **8. Colour the data.** Each measure's name, figures and changes wear its colour (tokens.css 6a, one home), in text shades of 4.6:1 or better on every ground, always beside the word.
- **9. Which game is which on the home page.** One main button, "Play on the map"; the older game is "Play in four-year turns"; the top bar names both the same way, and Carry on shows only for a game still in play.
