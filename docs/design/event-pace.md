# Event pace on All Wales (rule E1), 29 November 2026

Can trouble the board grows come more often in 2027 to 2034 without losing 2030 or the note 5 marks? Measured on scratch copies of `public/board-model.wales.json`; `model/` is unchanged.

Cards: grown events due 2027 to 2034, mean per game. 2030: games of 200 won by a human-style player (two builds a year in the branch that fits the board best). Marks: `scripts/board-balance.ts --quick`.

| E1 setting | Cards | Human wins 2030 | Marks of 46 | Note 5 of 5 |
|---|---|---|---|---|
| Now (gap 2) | 4.0 | 150 | 38 | 5 |
| gap 1 | 7.3 | 164 | 34 | 3 |
| gap 1, warn 2 | 6.7 | 150 | 34 | 2 |
| gap 1, jitter 1 | 5.2 | 153 | 36 | 3 |
| gap 3, at once 2 | 5.4 | 150 | 37 | 4 |

Marks not run: gap 1 with first 3 (6.9 cards, 163 wins), gap 1 with first 4 (6.5, 163), gap 2 with at once 2 (7.5, 150).

## What it shows

- The pace does not decide 2030. Building nothing, or the first allowed project, wins 150 of 200 under every setting, now included: the 50 living-language starts lose, the rest win. The earlier "no game of 200 won" for gap 1 did not reproduce.
- The limit is note 5. No setting with more cards keeps all five marks. Now passes with little room: Autopilot in the kind future is -2.9 (floor -3), the best tenth +20.5 (floor +20). Every faster setting puts Autopilot at -3.1 or -3.2. Gap 1 also drops good play to +7.1 (floor 8).
- One try outside E1: gap 1, jitter 1 with E3 eased (economy 0.21, prices 0.124, age 0.03) put Autopilot at -3.0, the best tenth at +19.7: 36 of 46.

## Recommendation

Nearest: two at once every three years. A third more cards, 2030 unchanged, one note 5 mark missed by 0.2 (Doing nothing costs, kind future -3.2). It needs a small E3 easing in the same change (not yet tuned) and a full run. Under `rules:` in `model/board/boards/wales/board.yaml`:

```yaml
  E1: { grown_gap_years: 3, grown_at_once: 2 }
```

Caveat: cards come in pairs, so fewer moments, each bigger. For a steady beat, gap 1 with jitter 1 gives a card every one or two years, at two near misses.
