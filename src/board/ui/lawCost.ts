/**
 * What a law change would do to backing, council by council, before you make it (playtest 9,
 * must-fix 2: "3 of 10 councils back you" a moment after three laws, with "some people will mind"
 * the only warning). Worked out by the engine itself: the change is applied to a copy of the board
 * and each council's backing compared, so the sheet can never say other than what passing it does.
 *
 * The counts are of live backing (`backersNow`), never `election()`: on an election step that
 * returns the count just held, before and after alike, which is exactly when a win offers a law
 * (playtest 10, must-fix 2: "9 of 10 now, 9 after" as six councils were about to drop).
 *
 * The people share goes with the count, since the election is won on people, not councils (cold
 * recheck, new 3: "12 now, 12 after" above "you would lose after", as a big council swapped for a small one).
 */
import { act } from "../engine/api";
import type { BoardModel, BoardState, CouncilCode, ElectionResult } from "../engine/api";
import { backersNow, p4 } from "./electionTargets";
import { councilView } from "./engine";
import { t } from "./lang";
import { councilName, listOf } from "./words";

export interface LawCost {
  /** Backing change in each council that moves by at least 0.05, largest fall first. */
  changes: { council: CouncilCode; delta: number }[];
  backersNow: number;
  backersAfter: number;
  /** Who backs you now, and after the change (the lists behind the two counts). */
  nowBackers: CouncilCode[];
  afterBackers: CouncilCode[];
  /** The share of the people (0 to 1) in the councils that back you, now and after. */
  peopleNow: number;
  peopleAfter: number;
  /** Councils that back you now and would not after, and the reverse. */
  lost: CouncilCode[];
  won: CouncilCode[];
  /** The next election if held now, and after the change. */
  resultNow: ElectionResult;
  resultAfter: ElectionResult;
}

export function lawCost(model: BoardModel, state: BoardState, law: string, pass: boolean): LawCost | null {
  try {
    // judged as if a change were left, so the cost shows even when this term's change is used
    const after = act(model, { ...state, lawChangesLeft: Math.max(1, state.lawChangesLeft) }, { kind: "law", law, pass });
    const changes = model.game.councils
      .map((council) => ({ council, delta: councilView(model, after, council).backing - councilView(model, state, council).backing }))
      .filter((c) => Math.abs(c.delta) >= 0.05)
      .sort((a, b) => a.delta - b.delta);
    const now = backersNow(model, state), then = backersNow(model, after);
    return {
      changes,
      backersNow: now.backers.length,
      backersAfter: then.backers.length,
      nowBackers: now.backers,
      afterBackers: then.backers,
      peopleNow: now.peopleShare,
      peopleAfter: then.peopleShare,
      lost: now.backers.filter((c) => !then.backers.includes(c)),
      won: then.backers.filter((c) => !now.backers.includes(c)),
      resultNow: now.result,
      resultAfter: then.result,
    };
  } catch {
    return null;
  }
}

/**
 * Who would stop and who would start backing you, by name, shown above any count by group: a
 * group's count can hold while its councils swap (check to 2034, blocker 2: Newport fell out under
 * "South East: 8 now, 8 after").
 */
export function flipWords(model: BoardModel, c: Pick<LawCost, "lost" | "won">): { stops: string | null; starts: string | null } {
  const names = (list: CouncilCode[]) => listOf(list.map((x) => councilName(model, x)));
  return {
    stops: c.lost.length ? t("boardui.laws.stops", { list: names(c.lost) }) : null,
    starts: c.won.length ? t("boardui.laws.starts", { list: names(c.won) }) : null,
  };
}

/**
 * A people share as "n in 100", on the same side of the win line as the result: a whole number,
 * or one decimal when rounding would put a win at or under half, or a loss over it. A loss on
 * parts (ADR 0020) with more than half the people behind you stays over the line, as it is.
 */
export function peopleShown(model: BoardModel, share: number, result: ElectionResult): number {
  const line = p4(model).winShare * 100, wins = result !== "lost" || share * 100 > line;
  const whole = Math.round(share * 100);
  if (wins ? whole > line : whole <= line) return whole;
  return wins ? Math.ceil(share * 1000 - 1e-9) / 10 : Math.floor(share * 1000 + 1e-9) / 10;
}
