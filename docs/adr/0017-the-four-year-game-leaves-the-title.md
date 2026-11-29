# 0017: The four-year turns game leaves the title, but still plays

*29 November 2026. Accepted. Luke: "get rid of it". Updates ADR 0006 (the board beside v1).*

**Context.** ADR 0006 kept the first game (Yfory, six four-year terms played with cards) beside the board as the short way to play. Since then the map game has grown All Wales, four regions, elections every four years, visits and the letter from 2050. Luke played both and could not see much difference: the map game now does the four-year game's job, with more in it. Two games that look alike on the title made a newcomer choose for no reason.

**Decision.**

- The title offers one game, the map. At first a saved four-year game still showed as "Carry on"; Luke read that as the old mode still being there, so it went too (same day). A saved game is kept in the browser and `#/yfory` carries it on.
- The top bar and the map game's start screen no longer link to it.
- `#/yfory` still opens and plays it, so old links work. Its engine, screens, tests and rule book pages stay, frozen.
- The atlas (Heddiw) and the rule book are unchanged: they are not games.

**Consequences.** One way in for a new player. The v1 code is now kept only for saved games and old links. Deleting it, with its rule book pages, its e2e specs and its i18n, is a later choice.
