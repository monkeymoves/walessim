# Next boards: what to add after All Wales and the South East

*29 November 2026. A plan. It keeps the three regions agreed in `v3-wales.md` section 7, ordered by value for effort. People are from `model/authorities.yaml`; link counts are from the built All Wales model (`nomis_census_odwp01ew`, `osm_rail_wales`, `os_open_rivers`).*

## Fix two seams first (small code, then every board is data)

1. **Content for some boards has no home.** `trunk-road-buses` and eight events (second homes, ferry trade, bridge closes and others) live in `boards/wales/`. A region that wants them must copy them, which ADR 0009 forbids. Moving them to the shared files would change the South East's bot table. Fix in `scripts/board/board-content.ts`: shared entries marked optional, taken by a `uses:` list in `board.yaml`.
2. **Tests name boards by hand.** About 15 test files list `["southeast", "wales"]`. They should read `boards:` from `game.yaml`.

A third seam matters only for board 2: `areas` are lists of flags, and `core` means `city`.

## 1. North (id `north`): best value

Six councils, Anglesey to Wrexham, 691,000 people, none over a quarter. In play already: 14 commuting links, 5 rail links (the coast line end to end), 5 river links (Dee, Elwy, Alyn).

- **Reuse:** places Bethesda and Rhyl; shared stubs Cheshire West and Wirral; the wales events above; sources `wg_sea_transport`, `wg-menai-bridge`, `wg-visitor-economy`, `language-housing`.
- **Write:** `board.yaml` (core `[city]` is Wrexham; edge `[rural, slate]`; own stubs for Powys and Ceredigion; Shropshire by id). `branch.yaml` "The coast road and the line", keystone renamed "Work moves west". `starts.yaml`: the shared three plus "A living language" with a `heartland` area. `words.yaml`: endings as "The joined-up north", northern examples.
- **New places (T3, no place map needed):** Holyhead (what the port is for) and Deeside (work that crosses the border).
- **Missing sources:** a slate landscape heritage source, if a slate event is wanted.

## 2. Mid and West (id `midwest`): most Welsh, one seam

Ceredigion, Powys, Gwynedd, Carmarthenshire, Pembrokeshire: 638,000 people, four of five heartland. 6 commuting links, 5 rail (Cambrian, Heart of Wales), 4 river (Dyfi, Teifi, Taf).

- **Seam:** no city, so `core` is empty and the city endings and the core first bot mean nothing. Let an area in `board.yaml` be a list of councils as well as flags, then set core to Carmarthenshire and Pembrokeshire.
- **Reuse:** Machynlleth and Bethesda; trunk road buses (its lever, with 6 commuting links); farm incomes, last bank, second homes, young come home; `wg-farm-incomes`, `wac-high-street-banking`, `wg_dyfi_bridge`.
- **Write:** branch "Market towns", keystone "Towns that keep their young"; a start on young people staying; stubs for Swansea, Neath Port Talbot, Conwy, Anglesey, Denbighshire, Shropshire, Herefordshire.
- **New places:** Aberystwyth (students and local homes) and a coast village of second homes (`statswales_ct1`).
- **Missing:** OS Open Roads for road names.

## 3. South West (id `southwest`): cheapest, thinnest

Pembrokeshire, Carmarthenshire, Swansea, Neath Port Talbot: 701,000 people, but 8 commuting links and 3 rail links: "where" is a small choice.

- **Reuse:** Port Talbot; ferry trade and the port's new trade; `ukgov_port_talbot_eaf`, `wg_sea_transport`.
- **Write:** branch "The bay and the ports", keystone "The ports find their next trade"; stubs Bridgend, Powys, Ceredigion.
- **New places:** Milford Haven and Llanelli, or it offers one visit of the six allowed.
- **Missing:** a port freight source (DfT) and an offshore energy source. Consider adding Bridgend and Ceredigion (16 commuting links) before building.

## Each board, before it is offered

Ship with `offered: false`. Then the strict build, `npm test`, the bot table, an e2e smoke game in both languages and one cold round. All Welsh stays `cy_review: true`.
