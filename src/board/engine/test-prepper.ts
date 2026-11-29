/**
 * A small player for protection tests (not a balance bot): each year it answers any event with its
 * first affordable response, then builds the `prepared_by` projects the live warnings name, in the
 * councils they warn, up to `perYear` builds; with nothing to prepare for, it builds the cheapest
 * allowed project now and then. It reads the game on its own rules, so a game may carry dials.
 * `onYear` sees the board before each year's builds (the build card test looks in there).
 */
import { act, advance, newBoard } from "./clock";
import { forecast as rawForecast } from "./events";
import { options as rawOptions } from "./projects";
import { ruledModel } from "./rule-overrides";
import { stepsOf } from "./time";
import type { BoardModel, BoardState, CouncilCode, RuleOverrides } from "./types";

/** What can be done and what is warned, on the game's own rules (as api.ts gives them). */
const options = (model: BoardModel, s: BoardState, council?: CouncilCode) => rawOptions(ruledModel(model, s), s, council);
const forecast = (model: BoardModel, s: BoardState) => rawForecast(ruledModel(model, s), s);

export function playPrepper(
  model: BoardModel, gameNumber: number, rules?: RuleOverrides, perYear = 2, onYear?: (s: BoardState) => void,
): BoardState {
  let s = newBoard(model, gameNumber, model.starts[gameNumber % model.starts.length]!.id, rules);
  for (let guard = 0; guard < 400 && s.phase !== "ended"; guard++) {
    for (let i = 0; i < 4 && s.phase === "respond"; i++) {
      const o = options(model, s).find((x) => x.allowed && x.action.kind === "respond");
      if (!o) break;
      s = act(model, s, o.action);
    }
    if (s.phase !== "play") break;
    onYear?.(s);
    let built = 0;
    for (const w of forecast(model, s).warnings.filter((x) => !x.good)) {
      for (const council of w.councils) {
        const o = options(model, s, council).find((x) => x.allowed && x.action.kind === "build" && w.preparedBy.includes(x.project ?? ""));
        if (o && built < perYear) { s = act(model, s, o.action); built++; }
      }
    }
    if (built === 0 && guard % 3 === 0) {
      const o = options(model, s).filter((x) => x.allowed && x.action.kind === "build").sort((a, b) => a.cost - b.cost)[0];
      if (o) s = act(model, s, o.action);
    }
    s = advance(model, s, { maxSteps: stepsOf(model, 1) }).state;
  }
  return s;
}
