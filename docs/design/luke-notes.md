# Luke's notes from playing

Things Luke noticed while playing the live game. The next fix round reads this file, fixes each open item, and marks it done with the commit.

## Open

None open. Notes 10 to 22 are done below.


## Done

Fixed in the cards round of 30 November 2026 (the commit "Source cards stay on screen; council card says what it means").

- **20. The source card is cut off.** In the atlas place panel the card hung off its tag and spilled past the panel, which cut it off or dragged the panel sideways, and near the top it slid under the "map is coloured by" box. Every source card now sits at the top of the page and places itself wholly in the window (`src/ui/parts/popoverSpot.ts`); Escape closes it and returns to its tag.
- **21. The Vale of Glamorgan's card talks about other councils.** When the next election does not turn on the council open, its line now says so before naming the ones it does: "You would win in 2030 without this council. It turns on keeping Rhondda Cynon Taf behind you."
- **22. The diamond on the bars means nothing.** It marks what people in that council ask for. The same diamond now starts the "Asking for" line, so the line is its key, and a screen reader hears "asked for here".

Fixed in the saves round of 30 November 2026 (the commit "Saved games list with delete").

- **19. Manage old games.** Games are kept in this browser's local storage, one a board. A "Saved games in this browser" list under the board picker names each one (game number and how far it got, or played to the end), opens its board, and deletes it after asking once more. Only that board's game goes; its settings and tips stay.

Fixed in the start round of 30 November 2026 (the commit "Ask where you play first").

- **18. Choosing a region is not obvious, and a region is the better first game.** "Where do you play?" is now the first question on the start sheet, a row of tabs with the four regions first and All Wales last, and a line saying a new player starts with one region. A new player opens on the South East.

Fixed in the regions round of 30 November 2026 (ADR 0020; the commit "Parts of Wales are scored and won").

- **16. Design how a part of Wales is scored and won.** On All Wales the result's fair share counts the two parts furthest behind, a part backs you by its people, a win needs 3 of the 5 parts, and a build's lift reaches the rest of its part at 0.2. Each part's chip says whether it backs you and marks the two furthest behind. "South East first" now wins about 1 election in 5.
- **17. The valleys branch is too strong.** Buses that meet the trains and the station quarter were trimmed (shared, every board), so Joined-up Wales leads the next branch by 2.6 on All Wales, not 9, and by 6 or less on every board.

Fixed in the round of 29 November 2026, late evening (ADR 0019; the commit "Seven laws, All Wales by region, an action bar").

- **13. Too few laws.** Seven laws now: a higher council tax on second homes, town centres for walking and buses, every new home built warm, and farm payments for nature joined the three, each measured on every board with the Laws pay probe before it went in.
- **14. All Wales should play regionally.** Rule S5: on All Wales a build's lift is also felt at 0.1 in every other council of its part of Wales (the build menu says so), and coins fall from 6 to 5 a year to match. Bigger shares made "South East first" as good as skilled play, so the share stays small until a design pass on how a part of Wales is scored and won.
- **15. Building is easy to miss.** An action bar at the top of the map: a Build stamp with the coins to spend (it opens the build menu where the Next line points), a Laws tab with the changes left, then the Next line.

Fixed in the trade-offs round of 29 November 2026 (ADR 0018; the commit "Laws pay, builds cost, All Wales by part").

- **10. Laws are unfairly penalised.** Each law now lifts measures (the laws sheet lists what it does, gains first) and costs about half the backing it did. A balance row, "Laws pay", fails a law that does not pay; the flood plain law now adds about +0.8 to +3 by 2050 on every board.
- **11. Not enough trade-offs.** Five builds whose catch named a cost now pay it (community energy and social homes: Nature; coastal wetlands and work up the line: Homes; room for rivers: Work), each with a bigger main lift to carry it.
- **12. All Wales is a treadmill.** Rule P3 (passed over) counts a start anywhere in a council's part of Wales on All Wales (`by_group`), so you look after five parts, not 22 councils. Skilled's "skill still wins" rose from 0.60 to 0.82.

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
