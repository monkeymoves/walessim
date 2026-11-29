/**
 * The words for a council's distance to the backing line, on the election card (TargetsCard.tsx)
 * and the council panel. Pure; tested in steadyTargets.test.ts.
 */
import type { TargetCouncil } from "./electionTargets";
import { justUnder } from "./words";

/**
 * A gap to the line at one decimal, so it adds up with the backing shown beside it (`backingShown`
 * cuts down): short of the line rounds up and is never "0"; above the line cuts down. A line met
 * is 0, never "0.1 more".
 */
export const gapShown = (gap: number, keep = false): number =>
  keep || gap <= 0 ? Math.max(0, Math.floor(gap * 10 + 1e-6) / 10) : Math.max(0.1, Math.ceil(gap * 10 - 1e-6) / 10);

/**
 * The words for one council's row. Just under the line reads "just under, one working project
 * tips it", with or without a named build, so "needs 0.1 more" never shows (check to 2034, blocker 5).
 */
export const targetKey = (c: Pick<TargetCouncil, "backing" | "gap">, at: number, keep = false): string =>
  keep ? (gapShown(c.gap, true) > 0 ? "boardclock.targets.keep" : "boardclock.targets.keepOn")
    : justUnder(c.backing, at) ? "boardclock.targets.justUnder" : "boardclock.targets.need";
