/**
 * The words of a place visit's result card (Luke's notes, item 4): how it went, why, and what it
 * changed, each from the engine's own `visitResult`, so the card never says a number the engine
 * did not use; and, before a light place's choice, how each option can go, from its grade rules.
 * Pure, so place/visitWords.test.ts checks them against whole games.
 */
import { formatNum, t } from "../lang";
import { GRADES, type BoardModel, type Condition, type Grade, type PlaceDef, type VisitBecause, type VisitResult } from "../../engine/api";
import { conditionWords } from "../blockers";
import { branchName, councilName, measureName, num, projectName, tx } from "../words";

const gradeWord = (g: Grade): string => t(`boardend.grade.${g}`);

/**
 * One condition as a clause: after the visit, why it went as it did ("Farms paid to hold water was
 * already working here", boardend.json `visit.cond.*`); before it, what would make it go so ("the
 * trains here are frequent", boardui.json `visit.if.*`). One rule for both, by the word set.
 */
function clause(model: BoardModel, c: Condition, words: "boardend.visit.cond" | "boardui.visit.if"): string {
  switch (c.kind) {
    case "project": {
      const where = c.where ?? "here";
      if (c.project) return t(`${words}.project.${where}`, { project: projectName(model, c.project) });
      if (c.tag) return t(`${words}.tag.${where}`, { tag: t(`boardend.visit.tag.${c.tag}`) });
      if (c.branch) return t(`${words}.branch.${where}`, { branch: branchName(model, c.branch) });
      return t(`${words}.other`);
    }
    case "link_quality": return t(`${words}.link_quality`, { quality: t(`boardui.quality.${c.at_least}`) });
    case "measure": return t(`${words}.measure.${c.op}`, { measure: measureName(model, c.measure), n: num(c.value ?? 0) });
    case "risk": return t(`${words}.risk`, { risk: t(`boardui.risk.${c.risk}`), step: t(`boardui.step.${c.at_least}`) });
    case "law": return t(`${words}.law`, { law: tx(model.laws.find((l) => l.id === c.law)?.name ?? c.law) });
    default: return t(`${words}.other`);
  }
}

/** One condition as a reason clause after the visit ("Farms paid to hold water was already working here"). */
export const reasonClause = (model: BoardModel, c: Condition): string => clause(model, c, "boardend.visit.cond");

type LightOption = NonNullable<PlaceDef["options"]>[number];

/**
 * How a light place's choice can go, said before it is made (cold playtest 11, should fix 6:
 * "You will see when you choose", then it went badly). Straight from the option's grade rules in
 * the place data, in the engine's order (the first that holds wins), then what it does otherwise.
 */
export function oddsLines(model: BoardModel, o: LightOption): string[] {
  if (!o.grades.length) return [t("boardui.visit.odds.only", { grade: gradeWord(o.default_grade) })];
  return [
    ...o.grades.map((g) => t("boardui.visit.odds.if", { grade: gradeWord(g.grade), reasons: g.when.map((c) => clause(model, c, "boardui.visit.if")).join(t("boardui.list.and")) })),
    t("boardui.visit.odds.else", { grade: gradeWord(o.default_grade) }),
  ];
}

/** The one plain sentence of why, and (for a default grade) what would have lifted it. */
export function whyLines(model: BoardModel, grade: Grade, because: VisitBecause): string[] {
  const g = gradeWord(grade);
  switch (because.kind) {
    case "rule": return [t("boardend.visit.why.rule", { grade: g, reason: because.when.map((c) => reasonClause(model, c)).join(t("boardui.list.and")) })];
    case "default": {
      const best = [...because.missed].sort((a, b) => GRADES.indexOf(b.grade) - GRADES.indexOf(a.grade))[0];
      const out = [t("boardend.visit.why.default", { grade: g })];
      if (best) out.push(t("boardend.visit.why.missed", { grade: gradeWord(best.grade), need: best.when.map((c) => conditionWords(model, c)).join(" ") }));
      return out;
    }
    case "tests": return [t("boardend.visit.why.tests", { passed: because.passed, total: because.total, grade: g })];
    case "no_pick": return [t("boardend.visit.why.noPick", { grade: g })];
    case "no_board": return [t("boardend.visit.why.noBoard", { grade: g })];
  }
}

/** A factor as the card shows it: up to two decimals (1.25, 1.5, 0.5), as rule V1 sets them. */
export const factorWords = (f: number): string => formatNum(f, { maximumFractionDigits: 2, useGrouping: false });

/** A change as the card shows it, signed, to two decimals, so a change the engine clamped small is never shown as nothing. */
export const changeWords = (n: number): string => (n > 0 ? "+" : n < 0 ? "−" : "") + factorWords(Math.abs(n));

/** What the visit changed: the project's strength there, backing in the council, then the option's own changes. */
export function changedLines(model: BoardModel, r: VisitResult): string[] {
  const council = councilName(model, r.council);
  const out: string[] = [];
  if (r.project) {
    const project = projectName(model, r.project.id);
    out.push(r.project.factor === 1
      ? t("boardend.visit.strength.same", { project, council })
      : t("boardend.visit.strength", { project, council, factor: factorWords(r.project.factor) }));
  } else if (r.noProject) {
    out.push(t("boardend.visit.strength.none", { project: projectName(model, r.noProject), council }));
  }
  out.push(r.backing.delta === 0
    ? t("boardend.visit.backing.none", { council, now: num(r.backing.now) })
    : t("boardend.visit.backing", { council, delta: changeWords(r.backing.delta), now: num(r.backing.now) }));
  for (const c of r.changes) out.push(t("boardend.visit.change", { quantity: measureName(model, c.quantity), council: councilName(model, c.council), delta: changeWords(c.delta) }));
  return out;
}
