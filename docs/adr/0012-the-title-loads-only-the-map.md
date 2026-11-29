# 0012: The title loads only the map, and gets the board ready

*29 November 2026. Accepted. From Luke's notes 6 and 9 (`docs/design/luke-notes.md`), the first-impressions round.*

**Context.** On a Fast 3G connection the title's map took about 6.4 seconds to appear and the board's start about 8.7. The shell fetched the first game's model (`public/model.json`, the largest file) before it would draw any map, though the title and the board never read it; the atlas and the rule book were in the first script; the geography was fetched only after the script ran; and the board's own code was fetched only after both data files had arrived.

**Decision.**

- The map's geography loads on its own (`startGeo` in `src/ui/shell/model.ts`), preloaded by `index.html` beside the script. The model loads only for the screens that read it: the atlas, the rule book and the four-year turns game (`startLoading`). The title and the board (`GEO_ONLY` in `App.tsx`) never wait for it.
- Every screen but the title is a lazy chunk.
- Once the title's map is drawn and the browser is idle, the title fetches the board's code, the list of boards and the model of the board `#/bwrdd` will open on (`src/board/ui/warm.ts`, which the title reaches only through `App.tsx`, the shell's one seam with the board, ADR 0006), so Play opens the start at once. Not on a phone, and not when the visitor asks to save data. The files come back from the browser's cache (Firebase serves the data files with an hour's `max-age`).
- The title reads the games' saves without loading either game. The board's keys have one home that imports nothing, `src/board/ui/saveKeys.ts`; the title asks its `savedBoard` through `App.tsx` (`TitleBoard.saved`), so the shell still reaches the board only there; a game that has reached 2050 sets `<prefix>ended`, so the title does not offer to carry it on. The first game's prefix is a copy, pinned by `src/ui/shell/saves.test.ts`.
- Strings by screen (the join of the round): `src/i18n/index.ts` loads only the title's areas (shell, parts, play2). Every other area is in `src/i18n/strings.ts`, which `App.tsx` fetches beside each lazy screen's code (`withStrings`) and `warm.ts` fetches with the board's. No module reads a string as it loads, so the two may arrive in either order. Tests load every area through `src/i18n/test-setup.ts`.

**Consequences.** Measured with Playwright on Fast 3G, cold cache: the whole title (buttons and map) in about 3.4 seconds (was 6.4 for the map; the buttons come about a second later than before, with the map); the board's start opened directly in about 6.6 (was 8.7); Play from the title to the board's start in about 0.5 (was 3.5). A visitor who reads the title spends about 200 KB they may not use. With strings by screen the first script fell from 173 KB to 65 KB compressed; the other strings (109 KB) come with the first screen that needs them.
