/**
 * The road to the top of a branch (playtest 8, should-fix 6: the keystone was not signposted until
 * too late): its keystone, its legacy project, and for each gate on the way what it needs, how many
 * are working and how many are being built. The gates are the branch's own `opens` conditions from
 * tree.yaml (counted as the engine counts them: working projects of that branch and tier, anywhere).
 */
import { keystoneLastStep, type BoardModel, type BoardState, type BranchDef, type Condition, type ProjectDef, type Tier } from "../engine/api";

export interface Gate {
  /** The tier this gate opens (2 or 3). */
  tier: Tier;
  /** The tier counted towards it. */
  from: Tier;
  need: number;
  /** The gate as tree.yaml writes it, for gateWords in blockers.ts. */
  condition: Condition;
  working: number;
  building: number;
  open: boolean;
}

export interface BranchPath {
  branch: BranchDef;
  keystone: ProjectDef | null;
  legacy: ProjectDef | null;
  gates: Gate[];
  /** "none", "building" or "working": where the keystone stands, anywhere on the board. */
  keystoneAt: "none" | "building" | "working";
  /** The last step a keystone can be started (game rule; engine time.ts keystoneLastStep). */
  lastStart: number;
}

/** Projects of a branch and tier standing anywhere with this status, as the engine counts a tier gate. */
export const tierCount = (model: BoardModel, state: BoardState, branch: string, tier: Tier, status: "working" | "building"): number =>
  state.projects.filter((p) => p.status === status && model.projects.some((d) => d.id === p.project && d.branch === branch && d.tier === tier)).length;

export function branchPath(model: BoardModel, state: BoardState, branch: BranchDef): BranchPath {
  const keystone = model.projects.find((p) => p.branch === branch.id && p.keystone) ?? null;
  const legacy = keystone ? model.projects.find((p) => p.legacy_of === keystone.id) ?? null : null;
  const gates: Gate[] = branch.tiers.filter((t) => t.tier > 1 && t.opens.length).map((t) => {
    const c = t.opens[0]!;
    const from = (c.kind === "project" && c.tier ? c.tier : t.tier - 1) as Tier;
    const need = c.kind === "project" ? c.at_least ?? 1 : 1;
    const working = tierCount(model, state, branch.id, from, "working");
    return { tier: t.tier, from, need, condition: c, working, building: tierCount(model, state, branch.id, from, "building"), open: working >= need };
  });
  const standing = keystone ? state.projects.filter((p) => p.project === keystone.id) : [];
  const keystoneAt = standing.some((p) => p.status !== "building") ? "working" : standing.length ? "building" : "none";
  return { branch, keystone, legacy, gates, keystoneAt, lastStart: keystoneLastStep(model) };
}

/** The first gate still shut, or null when the keystone's tier is open. */
export const nextGate = (path: BranchPath): Gate | null => path.gates.find((g) => !g.open) ?? null;

/** Still to start at a gate: the number needed, less those working or being built. */
export const gateLeft = (g: Gate): number => Math.max(0, g.need - g.working - g.building);

/**
 * The road that pays now, for the board's Next line (playtest 11: the winning play, concentrate on
 * one branch, was never said). An open keystone still in time comes first. Otherwise the branch
 * with the most of its gate's tier working or being built, a tie going to the fewest left; a gate
 * already all under way is passed over. Null when no branch is started: nothing is near.
 */
export function strongestRoad(model: BoardModel, state: BoardState): { path: BranchPath; gate: Gate | null } | null {
  const paths = model.branches.map((b) => branchPath(model, state, b)).filter((p) => p.keystone && p.keystoneAt === "none");
  const ready = paths.find((p) => !nextGate(p) && state.step <= p.lastStart);
  if (ready) return { path: ready, gate: null };
  const started = (g: Gate) => g.working + g.building;
  const roads = paths
    .map((path) => ({ path, gate: nextGate(path) }))
    .filter((r): r is { path: BranchPath; gate: Gate } => !!r.gate && gateLeft(r.gate) > 0 && started(r.gate) > 0)
    .sort((a, b) => started(b.gate) - started(a.gate) || gateLeft(a.gate) - gateLeft(b.gate));
  return roads[0] ?? null;
}
