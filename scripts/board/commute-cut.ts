/**
 * Each board's stubs and Census commute links, cut from the one commuting file,
 * model/data/board-commute-wales.json (pipeline/board/commute_wales.py; v3-wales.md section 3).
 *
 * The file keeps whole counts: every worker living in each Welsh council (`residents`), and how
 * many of them have a fixed workplace in each other Welsh council or in an English authority a
 * shared stub folds (`flows`). A board's link from a council in play goes to a council in play,
 * or to the stub that folds the destination (a regional board folds its Welsh neighbours too).
 * Counts folded into one stub are added before the 1 in 100 test, so a stub of two places counts
 * both. Anything else is left out: it is not on the board and no stub stands for it.
 */
import type { BoardStub, LinkDef, StubDef } from "../../src/board/engine/types";
import { BoardBuildError } from "./build-error";

export const COMMUTE_SOURCE = "nomis_census_odwp01ew";
/** Keep a link when at least 1 in 100 of the council's resident workers make the journey. */
export const MIN_SHARE = 0.01;

/** A place in England every board may name by id (the commuting file's `stubs`). */
export interface SharedStub extends StubDef {
  /** The authority codes (2021) whose workplaces count as this stub. */
  folds: string[];
  centre_town?: string;
}

/** model/data/board-commute-wales.json. */
export interface CommuteCounts {
  residents: Record<string, number>;
  flows: Record<string, Record<string, number>>;
  stubs: SharedStub[];
}

/**
 * The board's stubs, with what each folds. A shared stub is named by id alone; a board's own
 * stub gives all three of name, centre and folds. Without the commuting file there are no shared
 * stubs: those named by id are left out and listed in `missing`.
 */
export function boardStubs(entries: BoardStub[], shared: SharedStub[] | undefined, board: string): { stubs: SharedStub[]; missing: string[] } {
  const stubs: SharedStub[] = [], missing: string[] = [];
  for (const e of entries) {
    const own = [e.name, e.centre, e.folds].filter((x) => x !== undefined).length;
    if (own === 3) stubs.push({ id: e.id, name: e.name!, centre: e.centre!, folds: e.folds! });
    else if (own > 0) throw new BoardBuildError(`boards/${board}/board.yaml: stub ${e.id} gives some of name, centre and folds; give all three, or the id of a stub in model/data/board-commute-wales.json alone`);
    else if (!shared) missing.push(e.id);
    else {
      const s = shared.find((x) => x.id === e.id);
      if (!s) throw new BoardBuildError(`boards/${board}/board.yaml: stub ${e.id} is not in model/data/board-commute-wales.json; give it a name, centre and folds`);
      stubs.push(s);
    }
  }
  return { stubs, missing };
}

export interface CutInput {
  counts: CommuteCounts;
  /** Councils in play, in display order, with the slug used in link ids. */
  councils: { code: string; slug: string }[];
  stubs: SharedStub[];
}

/**
 * The board's commute links: for each council in display order, its destinations by workers,
 * most first. Ids are `commute:<from>-<to>`, the stub's id without "stub:" for a stub. A link to
 * a stub is `outside`. `dropped` lists destinations of 1 in 100 or more that are off the board
 * and in no stub.
 */
export function cutCommute(inp: CutInput): { links: LinkDef[]; dropped: { from: string; to: string; share: number }[] } {
  const slug = new Map(inp.councils.map((c) => [c.code, c.slug]));
  const stubOf = new Map<string, string>();
  for (const s of inp.stubs) for (const code of s.folds) {
    if (slug.has(code)) throw new BoardBuildError(`stub ${s.id} folds ${code}, which is on the board`);
    if (stubOf.has(code)) throw new BoardBuildError(`${code} is folded by two stubs, ${stubOf.get(code)} and ${s.id}`);
    stubOf.set(code, s.id);
  }
  const links: LinkDef[] = [], dropped: { from: string; to: string; share: number }[] = [];
  for (const { code: from, slug: fromSlug } of inp.councils) {
    const residents = inp.counts.residents[from];
    if (!residents) throw new BoardBuildError(`model/data/board-commute-wales.json has no resident workers for ${from}`);
    const workers = new Map<string, number>(), off = new Map<string, number>();
    for (const [dest, n] of Object.entries(inp.counts.flows[from] ?? {})) {
      if (dest === from) continue;
      const to = slug.has(dest) ? dest : stubOf.get(dest);
      if (to) workers.set(to, (workers.get(to) ?? 0) + n);
      else off.set(dest, n);
    }
    for (const [to, n] of off) if (n / residents >= MIN_SHARE) dropped.push({ from, to, share: round4(n / residents) });
    const order = [...workers].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    for (const [to, n] of order) {
      const share = n / residents;
      if (share < MIN_SHARE) continue;
      const outside = !slug.has(to);
      links.push({
        id: `commute:${fromSlug}-${outside ? to.replace(/^stub:/, "") : slug.get(to)}`,
        kind: "commute", from, to, share: round4(share), honesty: "real", sources: [COMMUTE_SOURCE],
        ...(outside ? { outside: true } : {}),
      });
    }
  }
  return { links, dropped };
}

const round4 = (x: number) => Number(x.toFixed(4));
