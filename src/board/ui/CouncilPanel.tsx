/**
 * The council panel (v2-board.md sections 3 and 6). Its top is three lines a newcomer reads: backs
 * you or not and why, the one build that helps most here (with Build), and what it asks for. The
 * rest folds under headings that open in one click, only the six bars open at first (cold playtest
 * 11: "a long scroll nobody reads"). A sheet on the right of the stage; the map zooms to the council.
 */
import { createMemo, For, Show, type JSX } from "solid-js";
import { lang, Pair, t, tn } from "./lang";
import { CloseButton, SourceTag, StampButton, TabButton, ThreadButton } from "../../ui/parts";
import type { Source } from "../../model/schema";
import type { BoardModel, CouncilView, MeasureId, PreviewChange } from "../engine/api";
import { eventNoun, RISK_KINDS, stepsOf } from "../engine/api";
import { Bar } from "./Bar";
import { Tinted } from "./Tinted";
import { changeMarks, measureMarks } from "./measureColours";
import * as eng from "./engine";
import { useGame } from "./game";
import { CouncilLinks } from "./CouncilLinks";
import { visitBlockWords } from "./blockers";
import { boardSource } from "./whyWords";
import { dealProjectLines, dealWords } from "./dealWords";
import { backingHolds, liftWords } from "./backingHolds";
import { councilTop, type CouncilTop } from "./councilTop";
import { electionTargets } from "./electionTargets";
import { gapShown } from "./targetWords";
import { openWhy } from "./whyWords";
import { backsAtOf } from "./mapLinks";
import { ruleParamOf } from "./rules";
import { backingShown, councilName, justUnder, listOf, measureName, num, outOf10, projectName, say, signed, tx, whenWords } from "./words";

/** A source as the board shows it, with no raw data ids in its notes (whyWords.ts). */
export const sourceOf = (model: BoardModel, id: string): Source | null => boardSource(model, id);

export function CouncilPanel(props: { code: string }): JSX.Element {
  const game = useGame();
  const model = game.model;
  const view = createMemo<CouncilView | null>(() => {
    const s = game.state();
    try { return s ? eng.councilView(model, s, props.code) : null; } catch (e) { console.warn(e); return null; }
  });
  const ghost = (m: MeasureId) => (game.preview()?.changes ?? []).filter((c: PreviewChange) => c.council === props.code && c.quantity === m).reduce((a, c) => a + c.delta, 0);
  const estimate = () => (game.state()?.step ?? 0) > 0;
  const step = () => game.state()?.step ?? 0;
  /** Young adults now against 2026, in whole numbers of 100 (a game estimate). */
  const youngChange = () => {
    const was = game.state()?.history[0]?.councils[props.code]?.young;
    const v = view();
    return was && v ? Math.round(((v.people.young - was) / was) * 100) : 0;
  };
  const shownMeasure = (): MeasureId | null => {
    const by = game.colourBy();
    return by === "backing" || by === "behind" || by === "none" ? null : by;
  };
  /** A visit offered here, and why it cannot be made now. */
  const visitBlock = () => {
    const s = game.state(), place = view()?.visit;
    return s && place ? visitBlockWords(model, s, place) : null;
  };
  /** What the map shows for this council, so the panel points back at the map. */
  const onMap = (): string[] => {
    const s = game.state(), v = view();
    if (!s || !v) return [];
    const out: string[] = [];
    const building = s.projects.filter((p) => p.status === "building" && (p.site.council === props.code || model.links.some((l) => l.id === p.site.link && (l.from === props.code || l.to === props.code))));
    if (building.length) {
      const first = Math.min(...building.map((p) => p.readyStep));
      // one ring per spot (MapMarks): this council's label, or the middle of each line it sits on
      const rings = new Set(building.map((p) => p.site.council ?? p.site.link)).size;
      out.push(t(building.length === 1 ? "boardui.council.mapRing.one" : "boardui.council.mapRing.other", { n: building.length, rings, when: whenWords(model, first + 1) }));
    }
    if (v.momentum !== "steady") out.push(t(`boardui.council.mapTip.${v.momentum}`));
    for (const w of game.forecast()?.warnings ?? []) {
      if (w.councils.includes(props.code)) out.push(t("boardui.council.mapWarn", { event: tx(w.name), noun: t(eventNoun(w.event)), when: whenWords(model, w.fromStep) }));
    }
    const working = v.projects.filter((p) => p.status !== "building").length;
    if (working) out.push(t(working === 1 ? "boardui.council.mapStitch.one" : "boardui.council.mapStitch.other", { n: working }));
    return out;
  };
  /** What on the rise or slipping does, from rule R2's own sizes (playtest 9, should-fix 7). */
  const momentumWhy = (m: "rising" | "slipping"): string => t(`boardui.council.momentumWhy.${m}`, {
    at: num(Math.abs(ruleParamOf(model, "R2", m === "rising" ? "rise_at" : "slip_at", 0.6))),
    years: num(ruleParamOf(model, "R2", "over_years", 4)),
    coins: num(ruleParamOf(model, "R2", "coins_per_year", 0.5)),
  });
  /** This council in the next election: needed to win, to win well, or to hold (the critic's one change). */
  const targetLine = (): string => {
    const s = game.state();
    if (!s) return "";
    const tg = electionTargets(model, s);
    if (!tg) return "";
    const find = <T extends { code: string }>(list: T[] | null) => list?.find((c) => c.code === props.code);
    const win = find(tg.win), well = find(tg.well), hold = find(tg.hold);
    // just under the line: the backing line above already says one working project tips it, so no "needs 0.1 more"
    if (win) return justUnder(win.backing, backsAtOf(model)) ? t("boardui.targets.here.winJustUnder", { year: tg.year }) : t("boardui.targets.here.win", { year: tg.year, gap: num(gapShown(win.gap)) });
    if (hold) {
      const g = gapShown(hold.gap, true);
      return `${t(`boardui.targets.here.hold.${tg.result === "strong_win" ? "strong_win" : "win"}`, { year: tg.year })} ${g > 0 ? t("boardui.targets.here.above", { gap: num(g) }) : t("boardui.targets.here.onLine")}`;
    }
    if (well && !tg.win?.length) return t("boardui.targets.here.well", { year: tg.year, gap: num(gapShown(well.gap)) });
    // not this council: say so, and name the ones it does turn on (Luke: the Vale's card read as if it were about Blaenau Gwent)
    const listed = (cs: { code: string }[]) => listOf(cs.map((c) => councilName(model, c.code)));
    if (tg.win?.length) return t("boardui.targets.here.othersWin", { year: tg.year, list: listed(tg.win) });
    const keep = tg.hold.slice(0, 2);
    return keep.length ? t(`boardui.targets.here.othersHold.${tg.result === "strong_win" ? "strong_win" : "win"}`, { year: tg.year, list: listed(keep) }) : "";
  };
  /** What holds backing under the line here, and the builds that would lift it most (must-fix 4). */
  const holds = createMemo(() => {
    const s = game.state(), v = view();
    if (!s || !v || v.backs || s.step === 0) return null;
    try { return backingHolds(model, s, props.code); } catch (e) { console.warn(e); return null; }
  });
  const top = createMemo<CouncilTop>(() => {
    const st = game.state();
    if (!st) return { why: null, best: null };
    try { return councilTop(model, st, props.code, holds()); } catch (e) { console.warn(e); return { why: null, best: null }; }
  });
  const toggleBuild = () => game.setSheet(game.sheet() === "build" ? null : "build");
  const canBuild = () => game.screen() === "board" && game.state()?.phase !== "ended";
  const openBackingWhy = () => {
    const s = game.state();
    if (!s) return;
    game.setWhyAt(openWhy(model, s, { council: props.code, measure: "backing", fromStep: 0, toStep: step() }));
  };
  const real = () => (view()?.real ?? []).filter((r) => (shownMeasure() ? r.measure === shownMeasure() : r.measure === view()?.asking[0]));

  return (
    <Show when={view()}>
      {(v) => (
        <aside class="bw-council sheet" aria-labelledby="bw-council-name" data-testid="bw-council">
          <header class="bw-council-head">
            <Pair single={lang() === "cy"} text={v().name} as="h2" class="t-1" id="bw-council-name" />
            <CloseButton label={t("boardui.close")} onClick={() => game.setSelected(null)} />
          </header>
          <div class="bw-council-top" data-testid="bw-council-top">
            <p class="bw-backs" classList={{ yes: v().backs }}>
              <b>{v().backs ? t("boardui.council.backs") : t("boardui.council.backsNot")}</b>{" "}
              <span class="data">{/* just under the line reads as such, not "4.9" for years (playtest 11 recheck, blocker 2) */}{t(!v().backs && justUnder(v().backing, backsAtOf(model)) ? "boardui.council.backingJustUnder" : "boardui.council.backing", { n: num(backingShown(v().backing)), at: num(backsAtOf(model)) })}</span>
              <Show when={top().why}><span class="bw-top-why"><Tinted text={top().why!} marks={measureMarks(model)} /></span></Show>
              {/* backing's own Why?: a law, a deal, a slip or a broken promise is named (playtest 9, must-fix 2) */}
              <ThreadButton class="bw-why" onClick={openBackingWhy} data-testid="bw-backing-why">
                {t("boardui.why.button")}
              </ThreadButton>
            </p>
            <Show when={top().best}>
              <p class="bw-best" data-testid="bw-best-build">
                <span><b>{t("boardui.council.bestLead")}</b> <Tinted text={top().best!} marks={measureMarks(model)} /></span>
                <Show when={canBuild()}>
                  <ThreadButton class="bw-best-go" onClick={toggleBuild} aria-expanded={game.sheet() === "build"}>{t("boardui.council.bestGo")}</ThreadButton>
                </Show>
              </p>
            </Show>
            {/* the diamond here is the key to the same diamond on the bars below (Luke: nothing said what it meant) */}
            <p class="bw-asking"><i class="bw-asked-mark" aria-hidden="true" /><Tinted text={t("boardui.council.asking", { a: measureName(model, v().asking[0]!), b: measureName(model, v().asking[1]!) })} marks={v().asking.flatMap((m) => changeMarks(model, m))} /></p>
          </div>
          <Show when={v().deal && v().deal!.kept === null}>
            <div class="warnstrip small" data-testid="bw-council-deal">
              <span><Tinted text={dealWords(model, game.state()!, v().deal!).what} marks={changeMarks(model, v().deal!.measure)} /></span>
              <For each={dealProjectLines(model, game.state()!, v().deal!)}>{(line) => <span class="bw-deal-project">{line}</span>}</For>
            </div>
          </Show>

          <div class="bw-council-scroll">
            {/* each fold opens in one click; only the bars start open (cold playtest 11) */}
            <details class="bw-fold" open>
              <summary class="label">{t("boardui.council.foldScores")}</summary>
              <ul class="bw-measures">
                <For each={v().measures}>
                  {(m) => (
                    <li classList={{ asked: v().asking.includes(m.id) }} data-measure={m.id}>
                      <span class="bw-m-name label m-ink">{measureName(model, m.id)}<Show when={v().asking.includes(m.id)}><span class="sr-only">{t("boardui.council.askedHere")}</span></Show></span>
                      <span class="bw-m-value data m-ink">{outOf10(m.score, estimate())}</span>
                      <Bar measure={m.id} value={m.score} was={m.seed} ghost={ghost(m.id)} label={`${measureName(model, m.id)}: ${outOf10(m.score, estimate())}`} />
                      <span class="bw-m-change small data">
                        <Show when={Math.abs(ghost(m.id)) >= 0.05} fallback={
                          <Show when={Math.abs(m.change) >= 0.05}>
                            <ThreadButton class="bw-why" onClick={() => game.setWhyAt({ council: props.code, measure: m.id, fromStep: Math.max(0, step() - stepsOf(model, 1)), toStep: step() })}>
                              {t("boardui.why.button")} {signed(m.change)}
                            </ThreadButton>
                          </Show>
                        }>
                          <span class="bw-ghostnote">{t("boardui.council.ifBuilt", { d: signed(ghost(m.id)) })}</span>
                        </Show>
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            </details>

            <details class="bw-fold">
              <summary class="label">{t("boardui.council.foldBacking")}</summary>
              <p class="small bw-backing-means">{t("boardui.council.backingMeans")} <span class="bw-honest">{t("boardui.honesty.game_estimate")}</span></p>
              <Show when={targetLine()}><p class="small bw-target-here" data-testid="bw-target-here">{targetLine()}</p></Show>
              <Show when={v().momentum !== "steady"}>
                <p class={`bw-momentum small ${v().momentum}`}><i aria-hidden="true" /><span><b>{t(`boardui.council.momentum.${v().momentum}`)}</b> {momentumWhy(v().momentum as "rising" | "slipping")}</span></p>
              </Show>
              <Show when={holds() && (holds()!.lines.length || holds()!.lifts.length)}>
                <div class="bw-holds" data-testid="bw-holds">
                  <p class="small"><b>{t("boardui.holds.title", { at: num(backsAtOf(model)) })}</b></p>
                  <ul class="small bw-holds-list"><For each={holds()!.lines}>{(line) => <li><Tinted text={line} marks={measureMarks(model)} /></li>}</For></ul>
                  <Show when={holds()!.rule}><p class="small bw-honest">{holds()!.rule}</p></Show>
                  <Show when={holds()!.lifts.length} fallback={<p class="small">{t("boardui.holds.noLift")}</p>}>
                    <p class="small"><b>{t("boardui.holds.lift")}</b></p>
                    <ul class="small bw-holds-lifts"><For each={holds()!.lifts}>{(l) => <li><Tinted text={liftWords(model, l)} marks={l.lifts.flatMap((x) => changeMarks(model, x.measure, x.delta))} /></li>}</For></ul>
                  </Show>
                </div>
              </Show>
            </details>

            <Show when={onMap().length}>
              <details class="bw-fold" data-testid="bw-onmap">
                <summary class="label">{t("boardui.council.onMap")}</summary>
                <ul class="bw-onmap small"><For each={onMap()}>{(line) => <li>{line}</li>}</For></ul>
              </details>
            </Show>

            <details class="bw-fold">
              <summary class="label"><Tinted text={t("boardui.council.real", { measure: measureName(model, shownMeasure() ?? v().asking[0]!) })} marks={changeMarks(model, shownMeasure() ?? v().asking[0]!)} /></summary>
              <ul class="bw-real">
                <For each={real()}>
                  {(r) => (
                    <li>
                      <span class="bw-real-name">{tx(r.name)}</span>
                      <span class="bw-real-val data">{num(r.value)} <span class="small">{tx(r.unit)}</span></span>
                      <SourceTag source={sourceOf(model, r.source)} year={r.year} />
                    </li>
                  )}
                </For>
              </ul>
              <p class="small">{t("boardui.council.realNote")}</p>
            </details>

            {/* CouncilLinks brings its own heading; the fold's summary stands in for it (panels.css) */}
            <details class="bw-fold bw-fold-links">
              <summary class="label">{t("boardui.council.links")}</summary>
              <CouncilLinks view={v()} />
            </details>

            <details class="bw-fold">
              <summary class="label">{t("boardui.council.people")}</summary>
              <ul class="bw-groups">
                <For each={v().groups}>
                  {(g) => (
                    <li>
                      <span class="bw-g-name">{tx(g.name)}</span>
                      <span class={`bw-mood mood-${g.mood}`}>{t(`boardui.mood.${g.mood}`)}</span>
                      <Show when={say(g.reason)}><span class="small bw-g-why">{say(g.reason)}</span></Show>
                    </li>
                  )}
                </For>
              </ul>
              <p class="small">{t("boardui.council.groupsNote")}</p>
              <Show when={Math.abs(youngChange()) >= 1}>
                <p class="small bw-young">{t(youngChange() < 0 ? "boardui.council.youngGone" : "boardui.council.youngCome", { n: Math.abs(youngChange()) })} <span class="bw-honest">{t("boardui.honesty.game_estimate")}</span></p>
              </Show>
            </details>

            <details class="bw-fold">
              <summary class="label">{t("boardui.council.risks")}</summary>
              <ul class="bw-risks">
                <For each={RISK_KINDS}>
                  {(k) => <li><span>{t(`boardui.risk.${k}`)}</span><span class="data">{t(`boardui.step.${v().risks[k]}`)}</span></li>}
                </For>
              </ul>
            </details>

            <details class="bw-fold">
              <summary class="label">{t("boardui.council.projects")}</summary>
              <Show when={v().freshStart}><p class="bw-fresh small">{t("boardui.council.freshStart")}</p></Show>
              <Show when={v().projects.length} fallback={<p class="small">{t("boardui.council.noProjects")}</p>}>
                <ul class="bw-here">
                  <For each={v().projects}>
                    {(p) => (
                      <li>
                        <span>{projectName(model, p.project)}</span>
                        <span class="small">
                          {p.status === "building"
                            ? t("boardui.project.building", { when: whenWords(model, p.readyStep + 1) })
                            : t(`boardui.project.${p.status}`, { level: p.level, max: 3 })}
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </details>
          </div>

          <footer class="bw-council-foot">
            <Show when={canBuild()}>
              <StampButton onClick={toggleBuild} aria-expanded={game.sheet() === "build"} data-testid="bw-build-here">
                {game.sheet() === "build" ? t("boardui.council.closeBuild") : t("boardui.council.build", { name: councilName(model, props.code) })}
              </StampButton>
            </Show>
            <Show when={v().visit}>
              <TabButton onClick={() => game.setVisit(v().visit)} why={visitBlock()} data-testid="bw-council-visit">{t("boardui.council.visit")}</TabButton>
              <p class="small bw-visit-note">{t("boardui.council.visitNote", { place: tx(model.places.find((p) => p.id === v().visit)?.name ?? "") })}</p>
            </Show>
          </footer>
        </aside>
      )}
    </Show>
  );
}
