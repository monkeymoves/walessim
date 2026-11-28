/**
 * The rule book's dials for the board: a game may start with some rule params changed from their
 * defaults (`BoardState.rules`, keyed `<rule id>.<param>`, e.g. "P4.strong_share"). The rule set is
 * shared by every board (ADR 0009), so a dial means the same on All Wales and on a region.
 *
 * - `cleanRules` is the one judge of what a game may carry: adjustable params only, each held to
 *   its range, and nothing equal to its default, so a game on the defaults carries no `rules`.
 * - `withRules` is the model as that game plays it: the same model with those params' defaults
 *   replaced. api.ts applies it on every call, so the rest of the engine reads `param` as before.
 * The bots and the balance script never pass rules: they always play the defaults.
 */
import type { BoardModel, BoardParam, BoardState, RuleOverrides } from "./types";

/** The param an override key names, or undefined. */
function paramOf(model: BoardModel, key: string): BoardParam | undefined {
  const dot = key.indexOf(".");
  if (dot <= 0) return undefined;
  return model.rules.find((r) => r.id === key.slice(0, dot))?.params[key.slice(dot + 1)];
}

/**
 * The overrides a game on this model may carry: keys naming an adjustable param, values held to
 * the param's range, values equal to the default dropped, keys in order. Anything else is left out.
 */
export function cleanRules(model: BoardModel, raw: Readonly<Record<string, unknown>> | undefined): RuleOverrides {
  const out: RuleOverrides = {};
  for (const key of Object.keys(raw ?? {}).sort()) {
    const v = raw![key];
    const p = paramOf(model, key);
    if (!p || !p.adjustable || typeof v !== "number" || !Number.isFinite(v)) continue;
    const held = Math.min(p.max, Math.max(p.min, v));
    if (held !== p.default) out[key] = held;
  }
  return out;
}

const cache = new WeakMap<BoardModel, Map<string, BoardModel>>();

/** The model with these overrides as its params' defaults. The same model when there are none. */
export function withRules(model: BoardModel, rules: RuleOverrides | undefined): BoardModel {
  const keys = Object.keys(rules ?? {});
  if (keys.length === 0) return model;
  const sig = JSON.stringify(rules);
  let byRules = cache.get(model);
  if (!byRules) cache.set(model, (byRules = new Map()));
  const hit = byRules.get(sig);
  if (hit) return hit;
  const changed = new Set(keys.map((k) => k.slice(0, k.indexOf("."))));
  const ruled: BoardModel = {
    ...model,
    rules: model.rules.map((r) => {
      if (!changed.has(r.id)) return r;
      const params = { ...r.params };
      for (const [name, p] of Object.entries(params)) {
        const v = rules![`${r.id}.${name}`];
        if (v !== undefined) params[name] = { ...p, default: v };
      }
      return { ...r, params };
    }),
  };
  byRules.set(sig, ruled);
  return ruled;
}

/** The model as this game plays it: its own rules over the model's defaults. */
export const ruledModel = (model: BoardModel, state: Pick<BoardState, "rules">): BoardModel => withRules(model, state.rules);
