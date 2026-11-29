/**
 * The words of a place visit's result card (Luke's notes, item 4): how it went, why, and what it
 * changed, each from the engine's own `visitResult`, so the card never says a number the engine
 * did not use. Pure, so place/visitWords.test.ts checks them against whole games.
 */
import { formatNum, t } from "../lang";
import { GRADES, type BoardModel, type Condition, type Grade, type VisitBecause, type VisitResult } from "../../engine/api";
import { conditionWords } from "../blockers";
import { branchName, councilName, measureName, num, projectName, tx } from "../words";

const gradeWord = (g: Grade): string => t(`boardend.grade.${g}`);

/** One condition as a reason clause ("Farms paid to hold water was already working here"). */
export function reasonClause(model: BoardModel, c: Condition): string {
  switch (c.kind) {
    case "project": {
      const where = c.where ?? "here";
      if (c.project) return t(`boardend.visit.cond.project.${where}`, { project: projectName(model, c.project) });
      if (c.tag) return t(`boardend.visit.cond.tag.${where}`, { tag: t(`boardend.visit.tag.${c.tag}`) });
      if (c.branch) return t(`boardend.visit.cond.branch.${where}`, { branch: branchName(model, c.branch) });
      return t("boardend.visit.cond.other");
    }
    case "link_quality": return t("boardend.visit.cond.link_quality", { quality: t(`boardui.quality.${c.at_least}`) });
    case "measure": return t(`boardend.visit.cond.measure.${c.op}`, { measure: measureName(model, c.measure), n: num(c.value ?? 0) });
    case "risk": return t("boardend.visit.cond.risk", { risk: t(`boardui.risk.${c.risk}`), step: t(`boardui.step.${c.at_least}`) });
    case "law": return t("boardend.visit.cond.law", { law: tx(model.laws.find((l) => l.id === c.law)?.name ?? c.law) });
    default: return t("boardend.visit.cond.other");
  }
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
