/**
 * Protection in words (luke-notes.md item 3): what the build card says about a live warning before
 * the player pays, what the warning slip says stops an event, and what the slip says once an event
 * was called off. One home for these sentences; the engine decides (events-protect.ts and
 * events-cover.ts), this only words it.
 */
import { eventNoun, type BoardModel, type CalledOffView, type ForecastWarning, type StoppedIn, type WarningCover } from "../engine/api";
import { t } from "./lang";
import { capFirst, councilList as names, councilName, listOf, orOf, projectName, whenWords } from "./words";

const projects = (model: BoardModel, ids: string[]): string => listOf(ids.map((p) => projectName(model, p)));

/** What the build card says about one live warning: the test holds each to the engine. */
export type CoverSay = "in_time" | "in_time_only" | "maybe" | "late" | "elsewhere" | "already";

/** Which line a cover gets, by its timing and the councils it reaches. */
export function coverSay(c: WarningCover): CoverSay {
  if (c.covers.length === 0) return c.left.length > 0 ? "elsewhere" : "already";
  if (c.timing === "too_late") return "late";
  if (c.timing === "maybe") return "maybe";
  return c.left.length > 0 ? "in_time_only" : "in_time";
}

/** One build card line for a live warning: in time or not, and the councils it covers. */
export function coverWords(model: BoardModel, c: WarningCover): string {
  const vars = {
    event: t(eventNoun(c.event)), when: whenWords(model, c.readyStep), from: whenWords(model, c.fromStep), to: whenWords(model, c.toStep),
    covered: names(model, c.covers), left: names(model, c.left), councils: names(model, c.left.length ? c.left : c.councils),
  };
  const once = model.events.find((e) => e.id === c.event)?.once;
  switch (coverSay(c)) {
    case "in_time": return t("boardclock.protect.card.inTime", vars);
    case "in_time_only": return t("boardclock.protect.card.inTimeOnly", vars);
    case "maybe": return t("boardclock.protect.card.maybe", vars);
    case "late": return once ? t("boardclock.protect.card.late", vars) : `${t("boardclock.protect.card.late", vars)} ${t("boardclock.protect.card.after", vars)}`;
    case "elsewhere": return capFirst(t("boardclock.protect.card.elsewhere", vars));
    case "already": return capFirst(t("boardclock.protect.card.already", vars));
  }
}

/** What calls a warned event off, and where it already is: the warning slip's lines. */
export function slipWords(model: BoardModel, w: ForecastWarning): string[] {
  if (w.good) return [];
  const grown = model.events.find((e) => e.id === w.event)?.origin === "grown";
  const out: string[] = [];
  if (w.preparedBy.length) out.push(t("boardclock.protect.slip.stops", { list: orOf(w.preparedBy.map((p) => projectName(model, p))) }));
  if (grown) out.push(t("boardclock.protect.slip.grown"));
  out.push(...w.stoppedIn.map((s) => stoppedLine(model, s, "slip")));
  if (w.stoppedIn.length < w.councils.length) out.push(t("boardclock.protect.slip.lands"));
  return out;
}

/** One council an event is (slip) or was (off) called off in, and why. */
function stoppedLine(model: BoardModel, s: StoppedIn, when: "slip" | "off"): string {
  const council = councilName(model, s.council);
  const vars = { council, projects: projects(model, s.by) };
  if (when === "slip") return s.by.length ? t("boardclock.protect.slip.already", vars) : t("boardclock.protect.slip.eased", vars);
  return s.by.length ? t("boardclock.protect.off.by", vars) : t("boardclock.protect.off.eased", vars);
}

/** The called-off slip's lines: where it was called off and by what, and where it still came. */
export function calledOffWords(model: BoardModel, c: CalledOffView): string[] {
  const out = c.stopped.map((s) => stoppedLine(model, s, "off"));
  if (c.landed.length) out.push(t("boardclock.protect.off.landed", { list: names(model, c.landed) }));
  return out;
}
