# The Usk valley: research for the South East's fourth place

Research note for Luke's notes item 4 ("we should visit 4 different areas"): the South East board had only three places in play (the Rhondda, Ebbw Vale, the Gwent Levels). Written 28 November 2026. The place is `model/board/places/usk-valley.yaml`; its sources are in `model/sources-extra.yaml` and `docs/data-licences.md`.

How to read it (as `docs/research/v3-places.md`):

- **Figures** were read on 28 November 2026 from the open source named. Only the figures in the table below are shown to the player.
- **"To check"** marks a fact or licence I could not confirm from a primary open page.
- **Options and effects** are game design, not findings. No real body has agreed to any option. Every effect size and grade rule is a game rule (tune).
- Rules kept: generic levers only (no parties, no current named schemes, no living politicians), pips not pounds, no em or en dashes.

## Why this place

- **Council:** Monmouthshire, `W06000021`, on both boards. Not used by any other place.
- **Template:** T3, one hard choice.
- **The choice is real and current:** the River Usk fails its phosphate targets worse than any other protected river in Wales, and new building that would add to it has been held up since 2021. Homes, farms and the sewage works all add phosphate, so the valley has to choose what gives first.
- **Tied to play:** offered when social homes, homes that pay their own bills, heat and homes, a station quarter, farms paid to hold water, slow the water, rivers given room, a repairs team or a Welsh-medium school are built touching Monmouthshire, or when rents rise, buyers rush in, the river runs dirty or water reaches new homes there (`offered_by`). Bot games on the South East reach it in most careful games (see the report in src/board/NEEDS.md, "[Luke 4]").

## New sources

| Id | What | Where | Licence | Year |
|---|---|---|---|---|
| `nrw-sac-phosphorus-2021` | Hatton-Ellis and Jones, Compliance Assessment of Welsh River SACs against Phosphorus Targets, NRW Evidence Report 489 | NRW report page; the assessment as a DataMapWales layer group `inspire-nrw:ComplianceAssessmentOfWelshRiverSacsAgainstPhosphorusTargets` | OGL v3.0 (the layer group's licence field). The report PDF states no licence: facts only | 2021 (data 2017 to 2019) |
| `nrw-phosphate-release-2021` | NRW news release, "Tighter phosphate targets change our view of the state of Welsh rivers", 21 January 2021 | nrw-newsroom.prgloo.com | No licence stated: facts only, **to check** | 2021 |
| `nrw-phosphorus-permits-2023` | NRW news, review of wastewater permits to reduce phosphorus and support affordable housing, 14 December 2023 | naturalresourceswales.gov.uk | No licence stated on the page: facts only, **to check** | 2023 |

## Facts

| # | Fact | Source id | Shown to the player |
|---|---|---|---|
| 1 | Of 107 water bodies assessed in Wales's nine river SACs (2017 to 2019 data), 42 (39%) passed their phosphorus targets and 65 (61%) failed. | `nrw-sac-phosphorus-2021` | No |
| 2 | The Usk was the worst: only 12% of its water bodies passed. Its table lists 2 passed and 15 failed of 17 assessed (others could not be assessed for lack of data). The release gives the same as 88% failing; the Wye was 67%. | `nrw-sac-phosphorus-2021` (Table 12), `nrw-phosphate-release-2021` | Yes: "15 of the 17 stretches of the Usk that could be checked failed their phosphate target. That is the highest share of any river checked in Wales." |
| 3 | Both main river stretches checked in Monmouthshire failed: the Usk from the Gavenny confluence (Abergavenny) to Olway Brook (annual mean 70 against a target of 50 micrograms a litre), and from Olway Brook to New Bridge, below the town of Usk (64 against 50). | `nrw-sac-phosphorus-2021` (Table 12) | No (supports the prompt) |
| 4 | NRW names land management, sewerage and foul water as the human sources of phosphate, and warns that warmer, drier summers will lower river flows and raise concentrations. | `nrw-phosphate-release-2021`, `nrw-sac-phosphorus-2021` | In words only: "New homes, farms and the sewage works all add to it" |
| 5 | Development in SAC river catchments has been on hold since the 2021 report. NRW is reviewing 171 water company permits for wastewater treatment works in SAC rivers. | `nrw-phosphorus-permits-2023` | In words only: "new homes here wait on it" |

## The hard choice

**Prompt:** "The river fails its health checks, and new homes here wait on it. What comes first?"

**Why it is hard:** fact 2 on screen, then "New homes, farms and the sewage works all add to it."

| Option | Branch | Gain | Loss | Effects (game rules) | Grades (game rules) |
|---|---|---|---|---|---|
| Clean the river first | landscape | Fix the sewage works and the worst run-off; the river starts to pass | Homes wait years more; rents keep climbing | nature +0.5, homes -0.2 | very well with farms paid to hold water here; well with a nature project here or one link away; else OK |
| Build the homes now | homes | Families and young people find homes again | More waste reaches a failing river | homes +0.4, young adults +0.1, nature -0.4 | badly where nature is below 5 of 10; well with social homes here; else OK |
| Each new home matched by a cut | none | Homes only as fast as farms and the works cut what reaches the river | Slow and hard to count; the river gets no better | homes +0.2, nature +0.1 | well with farms paid to hold water here or one link away; else OK |

The third option is a generic lever, not any current named scheme. Do not name the nutrient boards, the water company, any planning statement or the 2025 guidance in the game.

## What a local would notice if we got it wrong

- The Usk SAC runs through Powys too: the upper river (Brecon and the Senni, Crai, Tarell) fails as well. The place is about the lower valley in Monmouthshire (Abergavenny to Usk); do not say the failures are all Monmouthshire's.
- The Wye forms Monmouthshire's eastern edge and has its own, better known, phosphate story. Keep the place on the Usk; do not mix the two.
- "On hold" is NRW's word for development in the catchments generally, not a ban: some homes have gone ahead where they could show no extra phosphate. Say "wait on it", not "banned".
- Welsh names: Afon Wysg, Dyffryn Wysg, Y Fenni (Abergavenny), Brynbuga (Usk).

## Could not source

- How many homes in Monmouthshire have been held up (no open primary count found).
- The split of the Usk's phosphate between farms, sewage works and septic tanks (the source apportionment is in NRW and Welsh Government evidence packs I could not read whole; **to check** before any share is shown).
- The licence of NRW's news pages (facts only until checked).
