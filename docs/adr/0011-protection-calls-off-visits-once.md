# 0011: Protection calls trouble off; each place is visited once

*28 November 2026. Accepted. From Luke's notes 3 and 4 (`docs/design/luke-notes.md`). Amends v2-board.md section 7.3 rule 3 and section 9.*

**Context.** Luke played the live board and found that protection "does nothing": he built Make coal tips safe after a warning and the tip slipped anyway. Preparation only halved an event (E1 `prepared_cut`), only once the project was working, and a grown event landed without its trigger being checked again. Place visits came back to the same place and the same puzzle, and did not say how they went.

**Decision.**

- **Called off, not halved.** A warned event that is not good news is called off in a council where one of its `prepared_by` projects is working when it is due (upstream counts for an event that travels down a river). A grown event is also called off where its trigger no longer holds. The rest of its councils take it in full. Each called-off council leaves a `CalledOffRecord` in `BoardState.calledOff`. The rule's home is the header of `model/board/events.yaml`; the code is `src/board/engine/events-protect.ts`. E1 `prepared_cut` is gone.
- **Say it before and after.** The build card says, before the player pays, whether the build is working in time and which councils it covers (`events-cover.ts`, `src/board/ui/protectWords.ts`). After, a soft clock stop (`called_off`, its Look opens the slip), a "Called off" tab and slip, a hollow pip on the time line, a "Trouble called off" row on the end record, and the book's events page say what was stopped and by what. A warning called off everywhere counts as met ready for Holding the line and "Hard rain, held" (`metReady`).
- **Each place once, four a game.** A place is visited at most once a game, and a game holds at most `game.visits_max` visits (4, a game rule), made and offered together. An offer stays open until the player goes. The place's `offered_by` decides every offer. The South East gained a fourth place, the Usk valley, as data.

**Consequences.** Games get a little easier where the player prepares (the balance log for 28 November gives the marks). A player who builds after a warning is told plainly when it will be too late. Old saves carry no `calledOff` and read as none called off. The `visit:` field on projects and events, which repeated the places' `offered_by`, is gone: the place file is the one home.
