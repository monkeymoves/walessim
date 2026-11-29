/**
 * What to try next time (hour round: "make them want to play again"): one reason to go again,
 * read from this game's own record, shown with Play again under the result (Again.tsx).
 * 1. On a board with map groups, a group where no council backs you at the end.
 * 2. Else a branch you never started a project in.
 * 3. Else nothing here, and the screen names the nearest ending you did not build.
 * No words are written here: the screen says these with model/i18n/{en,cy}/boardend.json.
 */
import * as api from "../../engine/api";
import type { BoardModel, BoardState, Text } from "../../engine/api";
import { groupsOf } from "../groups";

export type NextTry =
  | { kind: "group"; name: Text; of: number }
  | { kind: "branch"; branch: string }
  | null;

/** A group with no backers at the end (the biggest first), else a branch never built, else null. */
export function nextTry(model: BoardModel, state: BoardState): NextTry {
  const backs = new Set(api.election(model, state).councils.filter((c) => c.backs).map((c) => c.code));
  const cold = groupsOf(model).filter((g) => g.councils.length && !g.councils.some((c) => backs.has(c)))
    .sort((a, b) => b.councils.length - a.councils.length)[0];
  if (cold) return { kind: "group", name: cold.name, of: cold.councils.length };
  const built = new Set(state.projects.map((p) => model.projects.find((d) => d.id === p.project)?.branch));
  const never = model.branches.find((b) => !built.has(b.id));
  return never ? { kind: "branch", branch: never.id } : null;
}
