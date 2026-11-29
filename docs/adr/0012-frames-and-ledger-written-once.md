# 0012: Frames and ledger records are written once; copies share them

*29 November 2026. Accepted. From `src/board/NEEDS.md` "[A2 join] All Wales bot games are slow". Amends ADR 0007 ("the engine clones the state once per `advance`").*

**Context.** `act`, `tick` and `advance` hand out a fresh state and never change the caller's. They did it with one `structuredClone` of the whole state. By 2050 on All Wales the ledger holds about ten thousand records and the yearly frames about half a megabyte, against about fifty kilobytes for everything else, so a bot game spent about a third of its time copying records nobody would change. A Skilled game on All Wales took about 12 seconds.

**Decision.**

- **Written once.** A yearly frame (`history`) and a ledger record are never changed after they are written. `foldLedger` folds a closing year into new records; it never edits old ones.
- **Shared, not copied.** `copyState` (`src/board/engine/copy-state.ts`) copies the `history` and `ledger` lists but shares their entries with the state they came from; everything else is copied deep, keys in the same order. The clock uses it in place of `structuredClone`.
- **Checked.** `copy-state.test.ts` plays whole games, every bot on the fixture and Skilled and Random on both real boards, with every frame and ledger record frozen, so code that changes one in place fails there.

**Consequences.** A Skilled game on All Wales takes about half as long, with the same results: the balance tables of both boards are the same line for line. Code that wants to change a past frame or ledger record must write a new one instead; the frozen games will say so if it does not.
