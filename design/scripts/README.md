# design/scripts

Helpers for looking at the game and its mockups: screenshots, headless checks and the mockup data.
None of them is part of the build or the tests (`npm test`), except `board-cy-lib.mjs`, which the
Welsh e2e spec imports. Browser scripts use Playwright from the project's `node_modules` and take
the page to open as `BASE`; serve the app first (`npm run dev`, or `npm run build` and
`npx vite preview --port 4173`).

One-off scripts for a single fix round were removed when the round closed. Write a new one in your
scratchpad; add it here only if it will be run again, with its usage on its first lines.

| Script | What it does | Run |
|---|---|---|
| `board-needs-play.mjs` | Plays a whole board game as a first-time player at the default speed, following the needs-you outline; shoots every moment the clock waits and checks one outline, round one element, nothing covering it. | `BASE=http://localhost:5173 BOARD_LANG=en OUT=<dir> node design/scripts/board-needs-play.mjs` |
| `board-needs-shots.mjs` | The needs-you outline and the chip on the main moments, at 1280 x 800 and 1440 x 900, English and Welsh. | `BASE=... OUT=<dir> node design/scripts/board-needs-shots.mjs` |
| `board-wales-shots.mjs` | The board picker, the All Wales board and a group zoom at 1280 x 800. Also exports `openPage` for the next script. | `BASE=... OUT=<dir> node design/scripts/board-wales-shots.mjs` |
| `board-wales-keys.mjs` | A whole All Wales game by keyboard only; checks focus, mark overlap and target sizes. | `BASE=... OUT=<dir> node design/scripts/board-wales-keys.mjs` |
| `board-headline-trace.ts` | Left for 2050, year by year, for a few bots on the default board: how early play moves the headline. `OVR="R1.quick_max_factor=3"` tries a rule param without a rebuild. | `npx tsx design/scripts/board-headline-trace.ts [games] [bot,bot]` |
| `board-cy-lib.mjs` (+ `.d.mts`) | English left on a Welsh board screen: the list of English-only strings and the Welsh faults finder. Imported by `tests/e2e/board-cy.spec.ts`. | (a library) |
| `pw-dev.config.ts` | Runs e2e specs against a dev server already running, without a build. | `BASE=... npx playwright test -c design/scripts/pw-dev.config.ts <spec>` |
| `live-check.mjs` | Loads any URL headlessly, prints console errors, saves a screenshot. Use after a deploy. | `node design/scripts/live-check.mjs <url> <out.png>` |
| `share-image.mjs` | Remakes `public/share.jpg` (the og:image) from the title screen. Re-run when the title or map changes. | `BASE=... node design/scripts/share-image.mjs` |
| `shot.mjs` | Screenshots a mockup HTML file. | `node design/scripts/shot.mjs <html> <out.png> [w] [h] [lang]` |
| `serve.mjs` | A tiny static server for `design/mockups/` (the `mockups` entry in `.claude/launch.json`). | `node design/scripts/serve.mjs <dir> <port>` |
| `build_mock_data.py` | Built `design/mockups/data/wales.js`, the national relief the map still reads through `scripts/build-geo.ts`. Kept as the record of how it was made. | `python3 -I build_mock_data.py <raw_dir> <out_js>` |
| `build_rhondda_data.py` | Built `design/mockups/data/rhondda.js`; `pipeline/build_place.py` is its general form. Kept as the record. | `python3 -I build_rhondda_data.py ...` (see its header) |

Engine-side tools (the bot balance table, the model build) live in `scripts/`; see
`docs/HOW-TO-EDIT.md`.
