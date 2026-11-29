# Luke's notes from playing

Things Luke noticed while playing the live game. The next fix round reads this file, fixes each open item, and marks it done with the commit.

## Open

None from the play notes (item 5 is done below; items 6 to 9 are further down).

## Done

Fixed in the range round of 29 November 2026 (commit 0844ea6; ADR 0013 and 0014, docs/design/board-balance-log.md "Luke's note 5, the range round").

- **5. Results feel "same same but different".** The years now wear down places where nothing is built (rule E3, hardest in the wet decades and kindest in quiet years), and the rare extremes have their own endings, The lost years and The bright years, so doing nothing ends about 6 down (13 in a hard future), careful play 10 to 13 up and the best above 20 in a few runs in 100, on both boards (the balance script checks Luke's targets every run).

Fixed in the round of 28 November 2026 (commit df08b82).

- **1. "Life in your years" is not understood.** The chip is now "Life in the region", out of 100, average so far; its tip says it scores the region, not you, why it differs from Left for 2050 (which decides your result), and the election line is gone. The end verdict takes the same name from one key.
- **2. Hatching on the "What you can build" sheet.** Branch cards are a plain tint with the hatch only as a strip down the left edge; warn words on a ticket use the deeper `--warn-on-stock` token (5.8:1 or better); a disabled button's hatch is an edge strip too. hatch.test.ts fails any new hatch behind words.
- **3. Protection "does nothing".** A protection working in a council when the event is due now calls it off there (no halving); a grown event is checked again when due. The build card says before you pay whether it is in time and which councils it covers; a "Called off" clock stop, tab and slip, a hollow pip on the time line, a "Trouble called off" row on the end record and the book say what was stopped and by what. Responses read as clean-up. ADR 0011.
- **4. Place visits repeat.** Each place is visited once a game, four visits a game at most, offers stay open, and a fourth South East place (the Usk valley) is in play. A result card says how it went, why, and what changed (the project's strength and backing there). All Wales now stops the clock for a visit.

Fixed in the first-impressions round of 29 November 2026 (commit 55d71d2, merged in the commit after 0844ea6).

- **6. The home page hides its own timeline.** The title, map, time strip and credits sit in one grid, so nothing covers the strip at 1280x800, 1440x900, 1920x1080 or on a phone; the title also loads in about half the time (ADR 0015).
- **7. Place visit maps: icons too small to tell apart.** Every mark keeps clear of names and other marks by one rule (src/map/clearSpots.ts, ADR 0016), tip marks are 24 px discs with leader lines, both games' place maps have a key, and names the frame would cut are dropped.
- **8. Colour the data.** Each measure's name, figures and changes wear its colour (tokens.css 6a, one home), in text shades of 4.6:1 or better on every ground, always beside the word.
- **9. Which game is which on the home page.** One main button, "Play on the map"; the older game is "Play in four-year turns"; the top bar names both the same way, and Carry on shows only for a game still in play.
