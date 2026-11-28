/**
 * How the story names a place: a council by its name, a town the board never shows always with its
 * council ("Treorchy, in Rhondda Cynon Taf"), in English and Welsh, and the river a flood reached a
 * council by. Used by the chapters (story-terms.ts) and the end's evidence lines (endings-evidence.ts).
 */
import { eventRiver, riverAt } from "./events";
import type { BoardModel, CouncilCode, EventRecord, Text } from "./types";

/** A council's name, or its code when the model lacks it. */
export const councilName = (model: BoardModel, code: CouncilCode): Text => model.councils.find((c) => c.code === code)?.name ?? { en: code, cy: code };

/**
 * A town the board never shows, always with its council (playtest 9, should-fix 2: "Treorchy"
 * while the letter came from Rhondda Cynon Taf): "Treorchy, in Rhondda Cynon Taf". The council's
 * first town that is not named like the council itself, so Merthyr Tydfil gives "Dowlais, in Merthyr
 * Tydfil", never "Merthyr Tydfil, in Merthyr Tydfil"; with no such town, the council's own name.
 * The ", in" joins two names as the v1 engine's `joinNames` joins a list with "and": grammar, not
 * copy. The Welsh takes the nasal mutation after "yn" ("Bargod, yng Nghaerffili", "Dowlais, ym
 * Merthyr Tudful") and is a draft for the fluent reviewer.
 */
export function townOf(model: BoardModel, code: CouncilCode): Text {
  const council = councilName(model, code);
  const town = model.councils.find((c) => c.code === code)?.towns.find((t) => t.en !== council.en);
  if (!town) return council;
  return { en: `${town.en}, in ${council.en}`, cy: `${town.cy || town.en}, ${ynPlace(council.cy || council.en)}`, cy_review: true };
}

/**
 * "yn" before a place, with the nasal mutation: "yng Nghaerffili", "ym Mhen-y-bont ar Ogwr", "yn
 * Nhor-faen", "ym Merthyr Tudful", "yn Rhondda Cynon Taf". The same rule as src/board/ui/cymraeg.ts
 * `ynPlace`, kept here because the engine imports no screen code.
 */
export function ynPlace(w: string): string {
  const l = w.toLowerCase();
  if (/^(ch|ph|th|dd|ll|rh|ng)/.test(l)) return `yn ${w}`;
  const rules: Record<string, [string, string]> = { c: ["yng", "Ngh"], p: ["ym", "Mh"], t: ["yn", "Nh"], g: ["yng", "Ng"], b: ["ym", "M"], d: ["yn", "N"] };
  const r = rules[l[0] ?? ""];
  if (r) return `${r[0]} ${r[1]}${w.slice(1)}`;
  return l[0] === "m" ? `ym ${w}` : `yn ${w}`;
}

/**
 * The river one event reached a council by. Where it landed (and for every council when the event
 * is not a flow downstream), the river kept on its record, events.ts `eventRiver`, so a chapter, an
 * evidence line and a turning point never name two rivers for one flood (playtest 10, must-fix 7:
 * "The Taff flooded homes in Rhondda Cynon Taf" beside "The Ely burst its banks in Rhondda Cynon
 * Taf"). Downstream, the river from where it landed to that council; else the council's own river.
 */
export function eventRiverAt(model: BoardModel, e: EventRecord, code: CouncilCode): Text | undefined {
  const i = e.councils.indexOf(code);
  if (i <= 0) return eventRiver(model, e) ?? riverAt(model, code);
  const top = e.councils[0];
  const link = model.links.find((l) => l.kind === "river" && l.name && ((l.from === top && l.to === code) || (l.from === code && l.to === top)));
  return link?.name ?? riverAt(model, code);
}
