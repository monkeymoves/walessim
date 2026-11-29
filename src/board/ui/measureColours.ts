/**
 * A measure in its own colour (luke-notes.md item 8). The colours live in one place,
 * docs/design/tokens.css section 6a, and CSS reads them through `[data-measure]`. This module only
 * names the goal each measure wears, for the map's canvas (which cannot read CSS), and finds the
 * words in a sentence to colour. measureColours.test.ts checks the names agree with the tokens.
 */
import type { STRAND_RAMPS } from "../../ui/atlas/ramps";
import type { BoardModel, MeasureId, WhyQuantity } from "../engine/api";
import { MEASURE_IDS } from "../engine/api";
import { aspirate, soft, ynPlace } from "./cymraeg";
import { lang } from "./lang";
import { measureName, signed } from "./words";

/** The goal whose yarn and map ramp each measure wears (GLOSSARY: Measure; plain-wales.md section 1.2). */
export const MEASURE_GOAL: Record<MeasureId, keyof typeof STRAND_RAMPS> = {
  work: "prosperous", homes: "cohesive", health: "healthier", nature: "resilient", welsh: "culture", climate: "global",
};

/** True for one of the six measures (not Backing, young adults or another quantity). */
export const isMeasure = (id: string | null | undefined): id is MeasureId => !!id && (MEASURE_IDS as readonly string[]).includes(id);

/** A word to colour in a sentence: a measure's name or its change, and the measure it belongs to. */
export interface Mark { word: string; measure: string | null | undefined }

/** A run of a sentence: plain, or in a measure's colour. */
export interface Part { text: string; measure?: MeasureId }

/**
 * Split a sentence so each marked word (of a measure) is its own run, every time it appears.
 * Marks of other quantities, and empty words, are left as plain text. Longer words win a tie, so
 * "Work and pay" is coloured whole, never only "Work".
 */
export function tintParts(text: string, marks: readonly Mark[]): Part[] {
  const ms = marks.filter((m): m is { word: string; measure: MeasureId } => !!m.word && isMeasure(m.measure)).sort((a, b) => b.word.length - a.word.length);
  const out: Part[] = [];
  let rest = text;
  while (rest) {
    let at = -1, hit: (typeof ms)[number] | null = null;
    for (const m of ms) {
      const i = rest.indexOf(m.word);
      if (i >= 0 && (at < 0 || i < at)) { at = i; hit = m; }
    }
    if (!hit) { out.push({ text: rest }); break; }
    if (at > 0) out.push({ text: rest.slice(0, at) });
    out.push({ text: hit.word, measure: hit.measure });
    rest = rest.slice(at + hit.word.length);
  }
  return out;
}

/**
 * The marks for one change: the quantity's name and, when given, its signed change ("+0.3"). In
 * Cymraeg the name may arrive without its article and mutated ("codi'r Gymraeg a diwylliant",
 * "a Chartrefi a chymuned"), so each of those forms is a mark too.
 */
export function changeMarks(model: BoardModel, quantity: WhyQuantity | string, delta?: number): Mark[] {
  const name = measureName(model, quantity as WhyQuantity);
  const bare = name.replace(/^Yr? /, "");
  const names = lang() === "cy" ? [...new Set([name, bare, soft(bare), aspirate(bare), ynPlace(bare).word])] : [name];
  const marks: Mark[] = names.map((word) => ({ word, measure: quantity }));
  return delta === undefined ? marks : [...marks, { word: signed(delta), measure: quantity }];
}

/** Every measure's name as a mark, for a built sentence that may name any of them. */
export const measureMarks = (model: BoardModel): Mark[] => MEASURE_IDS.flatMap((m) => changeMarks(model, m));
