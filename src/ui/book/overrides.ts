// Rule parameter overrides ("R13.coef": -1.2), one store per game. Each store keeps its changes in
// localStorage under its own key (set and removed singly, never cleared wholesale) and in the URL
// under its own parameter, so a changed rule set can be shared. A link's rules win over what this
// browser had stored.
//
// Two stores use this factory: the game in four-year turns (v1, below: etifeddiaeth.v1.overrides,
// ?rules=R13.coef:-1.2;R06.coef:1.1) and the board (./board/overrides.ts). Any override marks that
// game as a changed rule set. v1: pass paramOverrides() to newGame({ paramOverrides }); the shell
// shows the badge whenever isModified() is true.
import { createRoot, createSignal, type Accessor } from "solid-js";
import type { CompiledModel, Param } from "../../model/schema";

export type Overrides = Record<string, number>;

/** The least a rule parameter needs to be checked and dialled: v1's `Param` and the board's both fit. */
export interface DialParam { default: number; min: number; max: number; adjustable?: boolean }

export interface OverrideStore {
  /** The current overrides (reactive). */
  overrides: Accessor<Overrides>;
  /** True when any parameter differs from its default. */
  isModified: () => boolean;
  /** A copy, for a new game. */
  paramOverrides: () => Overrides;
  /** Set a parameter. Setting it back to its default removes the override. */
  setOverride: (key: string, value: number, defaultValue: number) => void;
  /** Put one parameter back to its default. */
  clearOverride: (key: string) => void;
  /** Put every parameter back (each key removed singly). */
  resetOverrides: () => void;
  /** Drop overrides a rule set does not accept (unknown, fixed, or out of range); returns the keys dropped. */
  prune: (paramOf: (key: string) => DialParam | null) => string[];
}

function parseUrl(urlParam: string): Overrides | null {
  if (typeof location === "undefined") return null;
  const raw = new URLSearchParams(location.search).get(urlParam);
  if (!raw) return null;
  const out: Overrides = {};
  for (const pair of raw.split(";")) {
    const i = pair.lastIndexOf(":");
    if (i <= 0) continue;
    const v = Number(pair.slice(i + 1));
    if (Number.isFinite(v)) out[pair.slice(0, i)] = v;
  }
  return out;
}

function readStored(key: string): Overrides {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const o = JSON.parse(raw) as unknown;
    if (!o || typeof o !== "object") return {};
    return Object.fromEntries(Object.entries(o as Record<string, unknown>).filter(([, v]) => typeof v === "number" && Number.isFinite(v))) as Overrides;
  } catch {
    return {};
  }
}

/** A store of overrides kept under `key` in this browser and `?<urlParam>=` in the address. */
export function createOverrideStore(opts: { key: string; urlParam: string }): OverrideStore {
  const [overrides, setSignal] = createRoot(() => createSignal<Overrides>(typeof window === "undefined" ? {} : (parseUrl(opts.urlParam) ?? readStored(opts.key))));

  function persist(o: Overrides): void {
    setSignal(o);
    try {
      if (Object.keys(o).length) localStorage.setItem(opts.key, JSON.stringify(o));
      else localStorage.removeItem(opts.key);
    } catch { /* storage blocked */ }
    if (typeof location !== "undefined" && typeof history !== "undefined") {
      const sp = new URLSearchParams(location.search);
      const enc = Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
      if (enc) sp.set(opts.urlParam, enc);
      else sp.delete(opts.urlParam);
      const q = sp.toString();
      history.replaceState(history.state, "", location.pathname + (q ? `?${q.replace(/%3A/g, ":").replace(/%3B/g, ";")}` : "") + location.hash);
    }
  }

  return {
    overrides,
    isModified: () => Object.keys(overrides()).length > 0,
    paramOverrides: () => ({ ...overrides() }),
    setOverride(key, value, defaultValue) {
      const next = { ...overrides() };
      if (Math.abs(value - defaultValue) < 1e-9) delete next[key];
      else next[key] = value;
      persist(next);
    },
    clearOverride(key) {
      const next = { ...overrides() };
      delete next[key];
      persist(next);
    },
    resetOverrides: () => persist({}),
    prune(paramOf) {
      const dropped: string[] = [];
      const next: Overrides = {};
      for (const [k, v] of Object.entries(overrides())) {
        const p = paramOf(k);
        if (!p || p.adjustable === false || v < Math.min(p.min, p.max) - 1e-9 || v > Math.max(p.min, p.max) + 1e-9) dropped.push(k);
        else if (Math.abs(v - p.default) > 1e-9) next[k] = v;
      }
      if (dropped.length || Object.keys(next).length !== Object.keys(overrides()).length) persist(next);
      return dropped;
    },
  };
}

// ---- the game in four-year turns (v1) ----

export const OVERRIDES_KEY = "etifeddiaeth.v1.overrides";

/** v1's store: its rule pages' dials, its badge and its new games. */
export const v1Rules = createOverrideStore({ key: OVERRIDES_KEY, urlParam: "rules" });

export const overrides = v1Rules.overrides;
export const isModified = v1Rules.isModified;
export const paramOverrides = v1Rules.paramOverrides;
export const setOverride = v1Rules.setOverride;
export const clearOverride = v1Rules.clearOverride;
export const resetOverrides = v1Rules.resetOverrides;

/** The parameter an override key names, or null. */
export function paramOf(model: CompiledModel, key: string): { ruleId: string; name: string; param: Param } | null {
  const dot = key.indexOf(".");
  if (dot <= 0) return null;
  const ruleId = key.slice(0, dot), name = key.slice(dot + 1);
  const rule = model.rules.find((r) => r.id === ruleId);
  const param = rule?.params[name];
  return param ? { ruleId, name, param } : null;
}

/** Drop overrides the model does not accept (unknown, fixed, or out of range). */
export function pruneOverrides(model: CompiledModel): string[] {
  return v1Rules.prune((k) => paramOf(model, k)?.param ?? null);
}
