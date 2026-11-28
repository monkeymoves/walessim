/**
 * Where a link project can stand (v3-wales.md section 3). A link project sits on a link between
 * two councils in play: a rail link by default, and also a commuting link when the project's
 * `link_kinds` says so (a fast bus on the trunk road), so a board with few railways, mid Wales,
 * still has a lever. One site for each pair of councils: a pair joined by rail is built on its
 * line; otherwise on the commuting link that carries the larger share of workers. Every rail link
 * stays its own site, as before.
 */
import type { BoardModel, BoardState, LinkDef, LinkKind, LinkQuality, ProjectDef } from "./types";

/** The link kinds a project can sit on: its own `link_kinds`, or rail. */
export const linkKindsOf = (def: Pick<ProjectDef, "link_kinds"> | undefined): LinkKind[] => def?.link_kinds ?? ["rail"];

const cache = new WeakMap<BoardModel, Map<string, LinkDef[]>>();

/** The links a project of these kinds can sit on, rail first, then commuting links by pair. */
export function linkSites(model: BoardModel, kinds: readonly LinkKind[] = ["rail"]): LinkDef[] {
  const key = [...kinds].sort().join(",");
  let byKinds = cache.get(model);
  if (!byKinds) cache.set(model, (byKinds = new Map()));
  const hit = byKinds.get(key);
  if (hit) return hit;
  const play = new Set(model.game.councils);
  const inPlay = (l: LinkDef) => play.has(l.from) && play.has(l.to);
  const pair = (l: LinkDef) => [l.from, l.to].sort().join("|");
  const out = kinds.includes("rail") ? model.links.filter((l) => l.kind === "rail" && inPlay(l)) : [];
  if (kinds.includes("commute")) {
    const taken = new Set(out.map(pair));
    const commute = model.links.filter((l) => l.kind === "commute" && inPlay(l)).sort((a, b) => (b.share ?? 0) - (a.share ?? 0) || a.id.localeCompare(b.id));
    for (const l of commute) {
      if (taken.has(pair(l))) continue;
      taken.add(pair(l));
      out.push(l);
    }
  }
  byKinds.set(key, out);
  return out;
}

/** Can this project stand on this link? */
export const onLinkSite = (model: BoardModel, def: Pick<ProjectDef, "link_kinds">, link: string): boolean => linkSites(model, linkKindsOf(def)).some((l) => l.id === link);

/**
 * A link's quality now: a rail link's always (its 2026 quality until a link project raises it); a
 * commuting link's only once a link project has stood on it (undefined before), so a board where
 * nothing is built on a commuting link reads exactly as before.
 */
export function linkQuality(state: Pick<BoardState, "linkQuality">, l: LinkDef): LinkQuality | undefined {
  if (l.kind === "rail") return state.linkQuality[l.id] ?? l.quality ?? 1;
  return l.kind === "commute" ? state.linkQuality[l.id] : undefined;
}

/** The best quality of any link touching this council (0 when none has one). */
export function bestQualityAt(model: BoardModel, state: Pick<BoardState, "linkQuality">, code: string): number {
  let best = 0;
  for (const l of model.links) if (l.from === code || l.to === code) best = Math.max(best, linkQuality(state, l) ?? 0);
  return best;
}

/** The best quality of a link joining two councils (1 when none joins them or none has one). */
export function qualityBetween(model: BoardModel, state: Pick<BoardState, "linkQuality">, a: string, b: string): number {
  let q = 1;
  for (const l of model.links) if ((l.from === a && l.to === b) || (l.from === b && l.to === a)) q = Math.max(q, linkQuality(state, l) ?? 1);
  return q;
}
