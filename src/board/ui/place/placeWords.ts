/**
 * Words for the place visit screens that do not need a screen to test: a T2 choice's notes beyond
 * its catch, and the sourced lines a place carries in its own words (boardend.json `<place id>.*`),
 * shown under the choice on every template. A place with no such lines shows none, so a new place
 * needs no code for them.
 */
import { hasKey, t } from "../lang";
import type { V1PlaceBoard } from "../../engine/api";

type Thread = NonNullable<V1PlaceBoard["options"]>[number];

/** The fact lines a place may carry, in the order shown (`.honest` is shown apart, in italic). */
export const FACT_LINES = ["history", "welsh", "wimd", "flood", "work"] as const;

/** The fact lines this place has words for, filled. */
export const placeFacts = (place: string): string[] => FACT_LINES.map((k) => `boardend.${place}.${k}`).filter((k) => hasKey(k)).map((k) => t(k));

/** A T2 choice's notes beyond its catch: what it pairs with, when the river turns on it, what it waits on. */
export function threadNotes(board: V1PlaceBoard, o: Thread): string[] {
  const out: string[] = [];
  if (o.pairs_with) {
    const n = board.options?.find((x) => x.id === o.pairs_with!.option)?.n;
    if (n !== undefined) out.push(t("boardend.threads.pairs", { n }));
  }
  if (o.river_flips_in) out.push(t("boardend.threads.riverFlips"));
  if (o.requires_card) out.push(t("boardend.threads.requires"));
  if (o.half_without_card) out.push(t("boardend.threads.half"));
  return out;
}
