/**
 * "Best here" at the head of the build menu (cold playtest 11: the menu was a wall of about 28
 * tickets). At most three builds that help this council most now, each with one line on why:
 *
 * 1. what the council asks for (rule P7): its lever builds, as the council panel and `bestBuild`
 *    (backingHolds.ts) read them from `councilView(...).lever`;
 * 2. the Next line's road (branchPath.ts `strongestRoad`, as nextWords.ts names it): a project here
 *    that counts towards its gate, or its open keystone;
 * 3. what people here care about, weighted by who cares (backingHolds.ts `liftsHere`, the engine's preview).
 *
 * One from each source first, so a lever never crowds out the road; then the rest in that order.
 * Only builds allowed now or short only of coins. Pure: bestHere.test.ts checks it over many games.
 */
import type { Action, ActionOption, BoardModel, BoardState, CouncilCode } from "../engine/api";
import { t } from "./lang";
import { liftsHere } from "./backingHolds";
import { strongestRoad } from "./branchPath";
import { councilView, options } from "./engine";
import { branchName, listOf, measureName, num, signed, whenWords } from "./words";

/** The most builds "Best here" shows. */
export const BEST_SHOWN = 3;

export interface Best { option: ActionOption; why: string }

const key = (a: Action) => JSON.stringify(a);

export function bestHere(model: BoardModel, state: BoardState, code: CouncilCode): Best[] {
  let opts: ActionOption[];
  try { opts = options(model, state, code); } catch { return []; }
  const open = opts.filter((o) => o.action.kind === "build" && (o.allowed || o.blockers.every((b) => b.kind === "coins")));
  const legacy = (o: ActionOption) => !!model.projects.find((p) => p.id === o.project)?.legacy_of;

  const asked: Best[] = [];
  try {
    const lever = councilView(model, state, code).lever;
    for (const b of lever.points > 0 ? lever.builds : []) {
      const o = open.find((x) => x.project === b.project);
      if (o) asked.push({ option: o, why: t("boardui.build.best.asked", { measure: measureName(model, b.measure), points: num(lever.points) }) });
    }
  } catch { /* a council the view cannot read has no lever */ }

  const road: Best[] = [];
  const r = strongestRoad(model, state);
  if (r && !r.gate) {
    const o = open.find((x) => x.project === r.path.keystone?.id);
    if (o) road.push({ option: o, why: t("boardui.build.best.keystone", { when: whenWords(model, r.path.lastStart) }) });
  } else if (r?.gate) {
    const g = r.gate, branch = r.path.branch.id;
    for (const o of open.filter((x) => x.branch === branch && x.tier === g.from && !legacy(x)).sort((a, b) => a.cost - b.cost)) {
      road.push({ option: o, why: t(`boardui.build.best.road.${g.tier}`, { branch: branchName(model, branch) }) });
    }
  }

  const cares: Best[] = liftsHere(model, state, code).map((l) => ({
    option: l.option,
    why: t("boardui.build.best.cares", { list: listOf(l.lifts.map((x) => `${measureName(model, x.measure)} ${signed(x.delta)}`)) }),
  }));

  const out: Best[] = [];
  const seen = (b: Best) => out.some((x) => x.option.project === b.option.project || key(x.option.action) === key(b.option.action));
  const sources = [asked, road, cares];
  for (const s of sources) { const b = s.find((x) => !seen(x)); if (b && out.length < BEST_SHOWN) out.push(b); }
  for (const s of sources) for (const b of s) if (out.length < BEST_SHOWN && !seen(b)) out.push(b);
  return out;
}
