/**
 * What a law does to the measures, read from its effects (Luke's note 10: the laws sheet showed a
 * law's cost in backing council by council, and its gain only in a sentence). One line per effect,
 * with where and when, so the gain and the cost sit side by side before you choose. Pure, tested in
 * lawDoes.test.ts: a law whose effect has no words here fails that test, not the screen.
 */
import type { BoardModel, Effect, LawDef } from "../engine/api";
import { t } from "./lang";
import { measureName, num, signed, tx } from "./words";

export interface LawLine {
  text: string;
  /** A cost: it lowers a measure or raises a risk. */
  down: boolean;
}

const whereWords = (e: Effect): string =>
  e.where === "flagged" && e.flag ? t(`boardui.laws.where.${e.flag}`) : t("boardui.laws.where.everywhere");

function lineOf(model: BoardModel, e: Effect): LawLine | null {
  const where = whereWords(e);
  let line: LawLine | null = null;
  if (e.kind === "measure") line = { text: t("boardui.laws.does.measure", { measure: measureName(model, e.measure), d: signed(e.points), where }), down: e.points < 0 };
  else if (e.kind === "risk") line = { text: t(e.steps < 0 ? "boardui.laws.does.riskDown" : "boardui.laws.does.riskUp", { risk: t(`boardui.risk.${e.risk}`), where }), down: e.steps > 0 };
  else if (e.kind === "coins") line = { text: t("boardui.laws.does.coins", { n: num(e.coins_per_year) }), down: e.coins_per_year < 0 };
  else if (e.kind === "block") {
    const rule = model.rules.find((r) => r.id === e.spread);
    line = { text: t("boardui.laws.does.block", { rule: rule ? tx(rule.name) : e.spread, n: Math.round(e.share * 100), where }), down: false };
  }
  if (line && e.after_years) line.text = t("boardui.laws.does.after", { line: line.text, n: num(e.after_years) });
  return line;
}

/** The law's lines, gains first, then costs, each in the law's own order. */
export function lawDoes(model: BoardModel, law: LawDef): LawLine[] {
  const lines = law.effects.map((e) => lineOf(model, e)).filter((l): l is LawLine => l !== null);
  return [...lines.filter((l) => !l.down), ...lines.filter((l) => l.down)];
}

/** Effects the sheet has no words for (the test keeps this empty for every board's laws). */
export function unspokenEffects(model: BoardModel, law: LawDef): Effect[] {
  return law.effects.filter((e) => lineOf(model, e) === null);
}
