/**
 * The result, first thing on the end screen (playtest 8, must-fix 1 and should-fix 13): the plain
 * verdict, then the score that decides it, Left for 2050, first and largest, with 2026 beside it;
 * then, smaller and marked as not deciding, the same Wales on autopilot ("doing nothing") and how
 * the years felt (playtest 9, should-fix 3: the headline led with "better than doing nothing").
 * Every figure is rounded as the top strip rounds it in play (Left for 2050 to a tenth, Life in the
 * region to a whole number), and every gap is worked from the figures shown, so "45.0" and "57.6"
 * never sit beside "about 13 points". Then your record: the promise and whether you kept it, the
 * place furthest behind in 2026 and in 2050, the elections, the deals and the trouble called off by
 * what you built. In a hard game it ends
 * on the turns you could have taken, so a loss reads as a story with a fork in it, not a grade.
 *
 * Cold playtest 11, must fix 8: the years wear Wales down, so careful play in a hard future can
 * end level with 2026 or below it while far ahead of doing nothing. The future is named under the
 * verdict line, and a hard one is called hard. Fun round: the verdict line always says the gap to
 * doing nothing first, then how Wales compares with 2026, since the gap is where play shows.
 */
import { For, Show, type JSX } from "solid-js";
import { formatNum, t } from "../lang";
import * as api from "../../engine/api";
import type { BoardModel, BoardState, CouncilCode, Ending, Frame } from "../../engine/api";
import { Best } from "./Best";
import { councilList, councilName, fill, listOf, measureName, outOf10, projectName, tx } from "../words";
import {
  backingAtEnd, calledOffOf, dealsOf, electionShares, electionsOf, shareShown, sharesShown, shownGap, hardGame, lowestIn, promiseOf, turnsNotTaken, verdictOf, type Turn, type Verdict as VerdictView,
} from "./record";
import { bandKey } from "./view";
import { Tinted } from "../Tinted";
import { changeMarks, measureMarks } from "../measureColours";
import { byGroupLine, GroupRecord } from "./GroupRecord";
import { bandLinesOf, signedTenth, tenthText as tenth, tenths } from "../clock/headway";

const whole = (n: number) => formatNum(Math.round(n));

export function Verdict(props: { model: BoardModel; state: BoardState; ending: Ending; frames: Frame[]; onCouncil: (c: CouncilCode) => void }): JSX.Element {
  const model = props.model;
  const v = verdictOf(props.ending, bandLinesOf(model));
  const promise = promiseOf(model, props.state);
  const then = lowestIn(model, props.frames[0]!);
  const now = lowestIn(model, props.frames[props.frames.length - 1]!);
  const elections = electionsOf(model, props.state);
  const deals = dealsOf(model, props.state);
  const calledOff = calledOffOf(model, props.state);
  const atEnd = backingAtEnd(model, props.state);
  const lines = sharesShown(model);
  const hard = hardGame(props.state, v);
  const endElection = (() => { try { return api.election(model, props.state); } catch { return null; } })();
  const endView = endElection?.councils ?? [];
  const shares = Object.fromEntries(endView.map((c) => [c.code, c.peopleShare]));
  const endBackers = endView.filter((c) => c.backs).map((c) => c.code);
  /** On a board with map groups, how many groups a strong win needs (rule P4), else 0. */
  const groupsToWinWell = endElection?.groupsForStrongWin ?? 0;
  const turns = hard ? turnsNotTaken(model, props.state, shares, electionShares(model).win) : [];
  // every gap in words comes from the figures the screen shows, to a tenth
  const gapStart = shownGap(v.start, v.left, v.vsStart);
  const gapNothing = shownGap(v.autopilot, v.left, v.vsNothing);
  const dNothing = v.vsNothing === "behind" ? -gapNothing : v.vsNothing === "ahead" ? gapNothing : tenths(v.left) - tenths(v.autopilot);
  return (
    <section class="be-verdict" aria-labelledby="be-verdict-title" data-testid="be-verdict">
      <p class="label" id="be-verdict-title">{t("boardend.verdict.label", { year: model.game.end_year })}</p>
      <p class="be-verdict-line" data-testid="be-band">{verdictLine(model, props.ending, v, gapNothing)}</p>
      <FutureLine model={model} state={props.state} v={v} />
      <p class="story">{t("boardend.verdict.decides")}</p>
      <div class="be-scores">
        <div class="be-score be-score-main" data-testid="be-vs-start">
          <p class="label">{t("boardend.verdict.left")}</p>
          <p class="be-score-big" data-testid="be-left" aria-label={t("boardend.verdict.vsStartAria", { start: tenth(v.start), left: tenth(v.left) })}>{tenth(v.left)}</p>
          <p class="small">{t(`boardend.verdict.start.${v.vsStart}`, { start: tenth(v.start), d: tenth(gapStart) })}</p>
        </div>
        <div class="be-score be-score-side" data-testid="be-vs-nothing">
          <p class="label">{t("boardend.verdict.vsNothing")}</p>
          <p class="be-score-mid" aria-label={t("boardend.verdict.vsNothingAria", { d: signedTenth(dNothing) })}>{signedTenth(dNothing)}</p>
          <p class="small">{t("boardend.verdict.nothingNote", { n: tenth(v.autopilot) })}</p>
        </div>
      </div>
      {/* the most visible thing after the result (cold playtest 11): what you did best */}
      <Best model={model} state={props.state} frames={props.frames} onCouncil={props.onCouncil} />
      <p class="small">{t("boardend.verdict.life", { name: t("boardui.strip.life"), life: whole(v.life) })}</p>

      <dl class="be-record" aria-label={t("boardend.record.title")} data-testid="be-record">
        <Show when={promise}>
          <div class="be-record-row">
            <dt class="label">{t("boardend.record.promise")}</dt>
            <dd class="story-small">
              <Tinted text={tx(promise!.text)} marks={measureMarks(model)} />{" "}
              <span class="strong">{promise!.kept === true ? t("boardend.record.promiseKept", { year: promise!.byYear })
                : promise!.kept === false ? t("boardend.record.promiseBroken", { year: promise!.byYear }) : t("boardend.record.promiseOpen")}</span>
            </dd>
          </div>
        </Show>
        <Show when={then && now}>
          <div class="be-record-row">
            <dt class="label">{t("boardend.record.lowest")}</dt>
            <dd class="story-small">{t("boardend.record.lowestValue", {
              then: councilName(model, then!.code), thenScore: outOf10(then!.score, false), now: councilName(model, now!.code), nowScore: outOf10(now!.score),
            })}</dd>
          </div>
        </Show>
        <GroupRecord model={model} first={props.frames[0]!} last={props.frames[props.frames.length - 1]!} backers={endBackers} />
        <div class="be-record-row">
          <dt class="label">{t("boardend.record.elections")}</dt>
          <dd class="story-small">
            <Show when={elections.length} fallback={t("boardend.record.noElections")}>
              <ul class="be-record-list" data-testid="be-record-elections">
                <For each={elections}>{(e, i) => (
                  <li>
                    {t("boardend.record.election", { year: e.year, result: t(`boardend.record.result.${e.result}`), n: e.backers, total: e.councils, share: e.share })}
                    <GroupLine text={byGroupLine(model, props.state.election.records[i()]!.backers)} />
                  </li>
                )}</For>
                <Show when={atEnd}>
                  <li data-testid="be-record-now">
                    {t("boardend.record.now", { year: atEnd!.year, n: atEnd!.backers, total: atEnd!.councils, share: atEnd!.share })}
                    <GroupLine text={byGroupLine(model, endBackers)} />
                  </li>
                </Show>
              </ul>
              <p class="small">{groupsToWinWell
                ? t("boardend.record.electionRuleGroups", { win: lines.win, strong: lines.strong, parts: endElection?.groupsForWin ?? 0, groups: groupsToWinWell, of: model.game.map_groups.length })
                : t("boardend.record.electionRule", { win: lines.win, strong: lines.strong })}</p>
            </Show>
          </dd>
        </div>
        <Show when={deals.length}>
          <div class="be-record-row">
            <dt class="label">{t("boardend.record.deals")}</dt>
            <dd class="story-small">
              <ul class="be-record-list" data-testid="be-record-deals">
                <For each={deals}>{(d) => <li><Tinted text={t(d.kept ? "boardend.record.dealKept" : "boardend.record.dealBroken", {
                  year: d.year, made: d.made, council: councilName(model, d.council), measure: measureName(model, d.measure),
                })} marks={changeMarks(model, d.measure)} /></li>}</For>
              </ul>
            </dd>
          </div>
        </Show>
        <Show when={calledOff.length}>
          <div class="be-record-row">
            <dt class="label">{t("boardend.record.calledOff")}</dt>
            <dd class="story-small">
              <ul class="be-record-list" data-testid="be-record-called-off">
                <For each={calledOff}>{(c) => <li>{t("boardend.record.calledOffLine", {
                  year: c.year, event: tx(model.events.find((e) => e.id === c.event)?.name ?? c.event), councils: councilList(model, c.councils), projects: listOf(c.projects.map((p) => projectName(model, p))),
                })}</li>}</For>
              </ul>
            </dd>
          </div>
        </Show>
      </dl>

      <Show when={turns.length}>
        <div class="be-turns" data-testid="be-turns">
          <h2 class="t-3">{t("boardend.turns.title")}</h2>
          <p class="story-small">{t("boardend.turns.intro")}</p>
          <ul class="be-turn-list">
            <For each={turns}>{(x) => <li class="story-small">{turnWords(model, x)}</li>}</For>
          </ul>
          <p class="small be-honest">{t("boardend.turns.note")}</p>
        </div>
      </Show>
    </section>
  );
}

/**
 * The verdict: the gap to doing nothing first, then "A hard 24 years." in a hard future, then the
 * band against 2026 (a board's own first, as `bandKey` reads it).
 */
export function verdictLine(model: BoardModel, ending: Ending, v: VerdictView, gapNothing: number): string {
  return [
    t(`boardend.verdict.nothing.${v.vsNothing}`, { d: tenth(gapNothing) }),
    v.hardFuture ? t("boardend.verdict.hard", { years: model.game.end_year - model.game.first_year }) : "",
    t(bandKey(ending.scores.band, model.game.board)),
  ].filter(Boolean).join(" ");
}

/** The future the game drew, named plainly, and called hard when doing nothing ended much worse. */
function FutureLine(props: { model: BoardModel; state: BoardState; v: VerdictView }): JSX.Element {
  const future = props.model.futures.find((f) => f.id === props.state.future);
  const fell = shownGap(props.v.start, props.v.autopilot, "behind");
  return (
    <Show when={future}>
      <p class="story" data-testid="be-future">{t(props.v.hardFuture ? "boardend.verdict.futureHard" : "boardend.verdict.future", {
        future: tx(future!.name), note: tx(future!.note), d: tenth(fell),
      })}</p>
    </Show>
  );
}

/** An election's backers by group, under its line, on a board with groups. */
function GroupLine(props: { text: string }): JSX.Element {
  return <Show when={props.text}><span class="small be-bygroup"> {props.text}</span></Show>;
}

/** One turn not taken, in words. */
export function turnWords(model: BoardModel, x: Turn): string {
  switch (x.kind) {
    case "election": {
      const share = formatNum(shareShown(model, x.share, "lost"));
      if (x.parts) return t("boardend.turns.electionParts", { year: x.year, share, parts: x.parts.backed, of: x.parts.of, councils: councilList(model, x.needed) });
      return x.needed.length
        ? t("boardend.turns.election", { year: x.year, share, councils: councilList(model, x.needed) })
        : t("boardend.turns.electionAlone", { year: x.year, share });
    }
    case "event": {
      // the event's own landed sentence, filled for where it landed; its name when that cannot be said whole
      const def = model.events.find((e) => e.id === x.event);
      const said = def ? fill(model, tx(def.landed), x.councils, x.river) : "";
      // an empty slot (no river here) leaves a gap: "{x}", two spaces, or a space before a stop
      const what = said && !/\{\w+\}|\s{2}|\s[.,]|^\s/.test(said)
        ? said : t("boardend.turns.eventNamed", { council: councilName(model, x.council), event: tx(def?.name ?? x.event) });
      return t("boardend.turns.event", { year: x.year, what, project: projectName(model, x.project) });
    }
    case "promise":
      return t("boardend.turns.promise", { year: x.year, text: tx(x.text) });
  }
}
