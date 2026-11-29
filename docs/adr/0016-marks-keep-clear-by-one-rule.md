# 0016: Marks on a map keep clear by one rule, and may move off their point

*29 November 2026. Accepted. From Luke's notes 7 (`docs/design/luke-notes.md`), the first-impressions round.*

**Context.** On the place maps the numbered squares were 15 pixels tall and crowded round the town, over each other and over its name, so a player could not tell which was which. On All Wales the stitches for working projects spiralled out from a council's point over the town names, and the board's build rings, momentum marks and words sat at fixed offsets, so in the South East they printed over the stitches and each other. Each layer had its own nudge (`spreadAnchors`, a tag repulsion in `place.ts`, a stitch spiral, `placeMarks`), and none knew about the others.

**Decision.**

- One pure rule, `src/map/clearSpots.ts`: each mark goes where it asks to sit or, if that is taken, on widening rings round its point, until its box is clear of the marks placed before it, of what is already printed there and of the other marks' points. It is used by the place maps' number tags (canvas and the board's close map), the national stitches and the board's rings, momentum marks and Wales-zoom marks. Words on the board (`layoutSlips`) still move a line at a time, but also clear what the map prints.
- A mark that has to move more than its own size off its point keeps a fine thread back to it (a leader line on the place maps, a dashed thread for a stitch or a ring), so it still says where it belongs.
- The national sheet tells marks drawn over it what it prints (`PaperMap.takenBoxes()`), and where the panels leave it clear (`clearBox()`); marks whose point is in view stay in view.
- Number tags are 24 pixel targets, and a place map has a key beside it, drawn by the map's own glyphs (`src/map/placeKey.ts`).
- At Wales zoom a council shows one stitch, with how many projects it stands for (`oneStitchEach`).

**Consequences.** Nothing prints over anything in the shots at 1280 by 800 (`design/shots-build/first/maps/`), at the cost of some marks sitting a little way from their council in the busiest part of the South East, with a thread back. The DOM marks are checked for overlap in e2e at Wales zoom and at every group's zoom (`board-density.spec.ts`); the canvas layout is checked by unit tests over many crowds (`clearSpots.test.ts`, `mapDensity.test.ts`).
