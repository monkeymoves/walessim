// The loaded model and national geography, shared by every screen (and by UI lead B's game).
// Loaded once: the geography for every map (startGeo), the model when a screen needs it
// (startLoading). Read with model() and geo(), which are null until ready.
import { createRoot, createSignal } from "solid-js";
import { loadModel } from "../../model/load";
import type { CompiledModel, Source } from "../../model/schema";
import { decodeGeo, type WalesGeo } from "../../map";

type Status = "loading" | "ready" | "error";

const store = createRoot(() => {
  const [model, setModel] = createSignal<CompiledModel | null>(null);
  const [geo, setGeo] = createSignal<WalesGeo | null>(null);
  const [status, setStatus] = createSignal<Status>("loading");
  const [error, setError] = createSignal<string | null>(null);
  return { model, setModel, geo, setGeo, status, setStatus, error, setError };
});

export const model = store.model;
export const geo = store.geo;
export const modelStatus = store.status;
export const modelError = store.error;

const base = (): string => (import.meta.env?.BASE_URL ?? "/");

let geoStarted: Promise<void> | null = null;
let started: Promise<void> | null = null;

const failed = (e: unknown): void => {
  console.error(e);
  store.setError(e instanceof Error ? e.message : String(e));
  store.setStatus("error");
};

/**
 * Start loading the map geography alone (idempotent). The title and the board need only this,
 * so they never wait for the model (the atlas, the rule book and the first game do).
 */
export function startGeo(): Promise<void> {
  if (geoStarted) return geoStarted;
  geoStarted = (async () => {
    try {
      const [rawGeo, rail] = await Promise.all([
        fetch(base() + "data/wales-geo.json").then((r) => {
          if (!r.ok) throw new Error(`wales-geo.json ${r.status}`);
          return r.json();
        }),
        fetch(base() + "data/wales-rail.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      store.setGeo(decodeGeo(rawGeo, rail));
    } catch (e) {
      failed(e);
    }
  })();
  return geoStarted;
}

/** Start loading the model and the map geography (idempotent). */
export function startLoading(): Promise<void> {
  if (started) return started;
  started = (async () => {
    try {
      const [m] = await Promise.all([loadModel(), startGeo()]);
      if (!store.geo()) return;
      store.setModel(m);
      store.setStatus("ready");
    } catch (e) {
      failed(e);
    }
  })();
  return started;
}

/** A source card by id, or null. */
export function sourceById(id: string | null | undefined): Source | null {
  const m = model();
  if (!m || !id) return null;
  return m.sources.find((s) => s.id === id) ?? null;
}
