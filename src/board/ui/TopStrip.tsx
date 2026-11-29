/**
 * The top strip (16.2.6): the date as the one loud thing, coins with a ring that fills towards the
 * next one, income a year, Left for 2050 as it stands, and how many councils back you. The map
 * below is the board.
 *
 * After playtest 8: the purse is named on the coin counter and warned before it fills
 * (./clock/coins.ts); "left if you build it" shows only while the build menu points at a project
 * that can be built; the headline shows one decimal, how it has moved since 2026, how much of it is
 * still being built and when that opens, and what it would be if you built the project pointed at
 * (./clock/headway.ts).
 *
 * After cold playtest 9 (should fix 8): the income a year is what comes in before the purse cuts
 * it (a full purse is said on its own line, never as "About +0 a year"), and when it has moved by a
 * quarter coin or more in the last year a line under it says why, from the engine's Why? for coins
 * (./clock/coins.ts `incomeParts`, `incomeChange`). The tip lists every part.
 *
 * v3: while the game waits for the player, a chip after the date says what for, in the outline's
 * words, and takes the focus there (./clock/NeedsYou.tsx). A game started on rules changed in the
 * rule book says so after it, with the changes in its tip (./ChangedRules.tsx).
 *
 * Cold playtest 11: Left for 2050 says where it stands against doing nothing, the same game on
 * autopilot (must fix 8: careful players were level with 2026 in a hard future and felt doomed);
 * what is still being built moved to its tip.
 *
 * Fun round: from the first build on, the chip's big figure is the gap to doing nothing ("+0.4
 * against doing nothing"), with Left for 2050 and 2026 on the line under it, since a build moves
 * Left for 2050 by tenths and the gap is where play shows. Life in the region left the strip (it
 * decides nothing); the end screen still gives it.
 * The backers chip says why on the first fall in backing (must fix 9). No line is cut short: each
 * wraps in its own width (must fix 6, styles/strip.css).
 *
 * Check to 2034, blocker 1: within a year of a count, the backers note names the councils passed
 * over (rule P3) will tip and the cheapest build that stops it in one; a fall it caused says so.
 */
import { createEffect, createMemo, createSignal, Match, onCleanup, onMount, Show, Switch, type JSX } from "solid-js";
import { formatNum, t, tn } from "./lang";
import { LangToggle, Tooltip } from "../../ui/parts";
import type { CoinsReport } from "../engine/api";
import { RULE_IDS, seasonOf, shownYear, stepOfYear, stepsOf, tick, why, yearOfStep } from "../engine/api";
import { coinNote, incomeChange, incomeParts, wholeCoins, type CoinNote, type IncomePart } from "./clock/coins";
import { backingFall, direction, headlineIf, headway, leadsWithGap, passedOverAhead, signedTenth as signed, tenthText as f1, tenths, vsNothing, type Headway } from "./clock/headway";
import { useGame } from "./game";
import { backersNow, p4 } from "./electionTargets";
import { ruleParamOf } from "./rules";
import { capFirst, councilName, incomeWords, listOf, projectName } from "./words";
import { winLever } from "./backingHolds";
import { NeedsChip, type Needs } from "./clock/NeedsYou";
import { RulesMark } from "./ChangedRules";
import { gameOverrides } from "./ruleChanges";

const INCOME_RULES = { coins: RULE_IDS.coins, careBill: RULE_IDS.careBill, momentum: RULE_IDS.momentum, weak: "B3" };

/** A coin with a ring round it that fills towards the next whole coin. */
function CoinRing(props: { coins: number }): JSX.Element {
  const whole = () => wholeCoins(props.coins);
  const part = () => Math.max(0, Math.min(1, props.coins - whole()));
  const C = 2 * Math.PI * 19;
  return (
    <span class="bw-coin" aria-hidden="true">
      <svg viewBox="0 0 44 44" width="44" height="44">
        <circle cx="22" cy="22" r="19" class="bw-coin-track" />
        <circle cx="22" cy="22" r="19" class="bw-coin-fill" stroke-dasharray={`${(part() * C).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 22 22)" />
      </svg>
      <span class="bw-coin-n figure-big">{whole()}</span>
    </span>
  );
}

export function TopStrip(props: { needs: Needs }): JSX.Element {
  const game = useGame();
  const model = game.model;
  const s = () => game.state()!;
  const season = () => seasonOf(model, s().step);
  const year = () => shownYear(model, s().step);
  /** Who backs you now: the one count the election card, the laws sheet and the council panel use (playtest 10 must-fix 6). */
  const backers = () => backersNow(model, s()).backers.length;
  // doing nothing plays the game on autopilot once (about half a second), so after the strip has drawn
  const [withNothing, setWithNothing] = createSignal(false);
  onMount(() => { const id = window.setTimeout(() => setWithNothing(true), 400); onCleanup(() => clearTimeout(id)); });
  const head = createMemo<Headway | null>(() => { try { return headway(model, s(), withNothing()); } catch (e) { console.warn(e); return null; } });
  const fall = () => backingFall(model, s(), backers());
  /** Held now you would lose: the first council to bring round and its one build, as the election card names it (recheck, blocker 1). */
  const lever = createMemo(() => { try { return winLever(model, s()); } catch (e) { console.warn(e); return null; } });
  const fallWords = (f: NonNullable<ReturnType<typeof backingFall>>) =>
    f.since !== null ? t(f.passed ? "boardclock.backers.fallTermPassed" : "boardclock.backers.fallTerm", { n: f.fewer, year: f.since })
      : t(f.passed ? "boardclock.backers.fallPassed" : "boardclock.backers.fall", { n: f.fewer });
  /** Passed over (rule P3) before the next count: the councils it tips, and the cheapest build that stops it in one (check to 2034, blocker 1). */
  const passedSoon = createMemo(() => { try { return passedOverAhead(model, s()); } catch (e) { console.warn(e); return null; } });
  const passedWords = (p: NonNullable<ReturnType<typeof passedSoon>>) => {
    const names = p.councils.map((c) => councilName(model, c));
    // one name and a count past two, so the note keeps to three lines; the tip names them all
    const list = names.length > 2 ? t("boardclock.backers.passedMore", { list: names[0]!, n: names.length - 1 }) : listOf(names);
    return p.build
      ? t("boardclock.backers.passedSoonBuild", { list, year: p.year, project: projectName(model, p.build.project), council: councilName(model, p.build.code) })
      : t("boardclock.backers.passedSoon", { list, year: p.year });
  };
  /** Coins in and out over one step: the last step run, or (before the first) a step tried on a copy. */
  const step = createMemo<CoinsReport | null>(() => {
    const last = game.clock.last();
    if (last) return last.coins;
    const st = game.state();
    if (!st || st.phase !== "play") return null;
    try { return tick(model, st).report.coins; } catch { return null; }
  });
  /** A year's income after costs, before the purse cuts it: coins not paid for a full purse still count here. */
  const perYear = () => {
    const c = step();
    return c ? (c.income + (c.lost ?? 0) - c.running - c.charges) * stepsOf(model, 1) : null;
  };
  /**
   * A whole closed year's income, in parts. The engine folds a closed year's records together, so
   * parts are read a year at a time. The first year also holds the opening coins (B1 `opening`),
   * which are not income, so it is never read.
   */
  const yearParts = (year: number): IncomePart[] => {
    if (year <= model.game.first_year) return [];
    const from = stepOfYear(model, year), to = stepOfYear(model, year + 1) - 1;
    return incomeParts(why(model, s(), { measure: "coins", fromStep: from, toStep: to }), 1, INCOME_RULES);
  };
  /** True when the purse cut a year's coins (its parts are then not the whole income). */
  const purseCut = (year: number): boolean => {
    const log = game.clock.coinLog();
    for (let k = stepOfYear(model, year); k < stepOfYear(model, year + 1); k++) if ((log[k]?.lost ?? 0) > 0 || !log[k]) return true;
    return false;
  };
  /** The last year closed. */
  const closed = () => yearOfStep(model, s().step) - 1;
  /** What moved the income most from the year before to the last closed year, when the purse cut neither. */
  const incomeMoved = createMemo(() => {
    const y = closed();
    if (y - 1 <= model.game.first_year || purseCut(y) || purseCut(y - 1)) return null;
    return incomeChange(yearParts(y), yearParts(y - 1));
  });
  const f1c = (n: number) => formatNum(Math.round(Math.abs(n) * 10) / 10, { maximumFractionDigits: 1 });
  const movedWords = () => {
    const m = incomeMoved();
    if (!m) return "";
    return t(`boardclock.income.why.${m.part.kind}.${m.change > 0 ? "up" : "down"}`, { n: f1c(m.change), project: m.part.project ? projectName(model, m.part.project) : "" });
  };
  /** Every part of a year's income, for the tip: what comes in, what goes out. */
  const partsWords = createMemo(() => {
    const parts = yearParts(closed());
    if (!parts.length) return "";
    const ins: string[] = [], outs: string[] = [];
    const run = parts.filter((p) => p.kind === "running");
    for (const p of parts) {
      if (p.kind === "running") continue;
      const words = t(`boardclock.income.part.${p.kind}`, { n: f1c(p.perYear), project: p.project ? projectName(model, p.project) : "" });
      (p.perYear >= 0 ? ins : outs).push(words);
    }
    if (run.length) outs.push(tn("boardclock.income.part.running", run.length, { n: f1c(run.reduce((a, p) => a + p.perYear, 0)), count: run.length }));
    return [ins.length ? t("boardclock.income.in", { list: listOf(ins) }) : "", outs.length ? t("boardclock.income.out", { list: listOf(outs) }) : ""].filter(Boolean).join(" ");
  });
  const purse = () => ruleParamOf(model, "B1", "purse_max", 0);
  const buildOpen = () => game.clock.shown().includes("build");
  const pointed = createMemo(() => {
    const p = game.preview();
    return buildOpen() && p?.allowed ? p : null;
  });
  const note = createMemo<CoinNote>(() => coinNote({
    coins: s().coins, purse: purse(), perYear: perYear(), buildOpen: buildOpen(),
    preview: pointed() ? { allowed: true, coinsAfter: pointed()!.coinsAfter } : null,
  }));
  /** Left for 2050 if the project pointed at were built now. */
  const ifBuilt = createMemo(() => { const p = pointed(); return p ? headlineIf(model, s(), p.action) : null; });
  /** Left for 2050 against 2026. */
  const sinceLine = () => (
    <span class={`bw-head-note bw-head-${direction(head()!.since)}`} data-testid="bw-head-since">
      {t(`boardclock.head.${direction(head()!.since)}`, { n: f1(Math.abs(head()!.since)), start: f1(head()!.start) })}
    </span>
  );
  /** Left for 2050 against doing nothing, once it has been played. */
  const nothingLine = () => (
    <Show when={vsNothing(head()!) !== null}>
      <span class={`bw-head-note bw-head-nothing bw-head-${direction(vsNothing(head()!)!)}`} data-testid="bw-head-nothing">
        {direction(vsNothing(head()!)!) === "same" ? t("boardclock.head.nothingLevel") : t("boardclock.head.nothing", { d: signed(vsNothing(head()!)!) })}
      </span>
    </Show>
  );
  /** Left for 2050's tip: what it is, what is still being built, and doing nothing now. */
  const headTip = (h: Headway): string => [
    t("boardclock.head.tip", { now: f1(h.now), start: f1(h.start) }),
    tenths(h.building) > 0 && h.buildingBy !== null
      ? `${h.buildingBy > model.game.end_year
        ? t("boardclock.head.buildingAfter", { n: f1(h.building), year: model.game.end_year })
        : t("boardclock.head.building", { n: f1(h.building), year: h.buildingBy })}.` : "",
    h.nothing !== null ? t("boardclock.head.nothingTip", { n: f1(h.nothing) }) : "",
  ].filter(Boolean).join(" ");
  /** The big figure: the gap to doing nothing from the first build on, else Left for 2050. */
  const gapLeads = () => leadsWithGap(head()!);
  // the big figure flashes when it moves, so a change of a tenth is seen (not when it first turns into the gap)
  const [moved, setMoved] = createSignal<"up" | "down" | null>(null);
  let shown: { gap: boolean; n: number } | null = null;
  let flash = 0;
  createEffect(() => {
    const h = head();
    if (!h) return;
    const next = leadsWithGap(h) ? { gap: true, n: vsNothing(h)! } : { gap: false, n: tenths(h.now) };
    if (shown && shown.gap === next.gap && next.n !== shown.n) {
      setMoved(next.n > shown.n ? "up" : "down");
      clearTimeout(flash);
      flash = window.setTimeout(() => setMoved(null), 1600);
    }
    shown = next;
  });
  onCleanup(() => clearTimeout(flash));
  return (
    <header class="bw-strip">
      <a class="bw-home" href="#/" title={t("boardui.home")} aria-label={t("boardui.home")}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M3 9.5 10 3l7 6.5M5 8v9h4v-5h2v5h4V8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter" />
        </svg>
      </a>
      <div class="bw-year" aria-live="off">
        <span class="t-year" data-testid="bw-year">{year()}</span>
        <span class="bw-yearnote">
          <b>{capFirst(t(`boardui.season.${season()}`))}</b>
          <span>{t("boardui.strip.left", { n: Math.max(0, model.game.end_year - year()) })}</span>
        </span>
      </div>
      <NeedsChip needs={props.needs} />
      <RulesMark model={game.baseModel} overrides={gameOverrides(s())} />
      <Tooltip heading={t("boardclock.purse.tipTitle")} content={[purse() > 0 ? t("boardclock.purse.tip", { n: purse() }) : t("boardui.strip.coinsNote"), partsWords()].filter(Boolean).join(" ")}>
        <div class="bw-coins" classList={{ soon: note().kind === "soon", full: note().kind === "full" }} tabindex="0" data-testid="bw-coins">
          <CoinRing coins={s().coins} />
          <span class="bw-coins-word">
            <span class="bw-coins-line">
              <Show when={purse() > 0} fallback={<b>{tn("boardui.strip.coins", wholeCoins(s().coins))}</b>}>
                <b data-testid="bw-purse">{t("boardclock.purse.count", { n: wholeCoins(s().coins), max: purse() })}</b>
              </Show>
            </span>
            <span class={`small bw-coins-note bw-coins-${note().kind}`} data-testid="bw-coins-note">
              <Switch>
                <Match when={note().kind === "after"}>{t("boardui.strip.coinsAfter", { n: (note() as { n: number }).n })}</Match>
                <Match when={note().kind === "full"}>{t("boardclock.purse.full")}</Match>
                <Match when={note().kind === "soon"}>{t("boardclock.purse.soon")}</Match>
                <Match when={note().kind === "income"}>{t("boardui.strip.income", { n: incomeWords(perYear()!) })}</Match>
                <Match when={true}>{t("boardui.strip.coinsNote")}</Match>
              </Switch>
            </span>
            <Show when={(note().kind === "income" || note().kind === "soon") && movedWords()}>
              <span class="small bw-coins-why" classList={{ down: (incomeMoved()?.change ?? 0) < 0 }} data-testid="bw-coins-why">{movedWords()}</span>
            </Show>
          </span>
        </div>
      </Tooltip>
      <Show when={head()}>
        <div class="bw-scores">
          <Tooltip heading={t("boardui.strip.left2050")} content={headTip(head()!)}>
            <span class="bw-score bw-score-main bw-head" classList={{ up: moved() === "up", down: moved() === "down" }} tabindex="0" data-testid="bw-score-left">
              <Show when={gapLeads()} fallback={<span class="bw-score-n figure-big" data-testid="bw-headline">{f1(head()!.now)}</span>}>
                <span class={`bw-score-n figure-big bw-head-gap bw-head-${direction(vsNothing(head()!)!)}`} data-testid="bw-headline">{signed(vsNothing(head()!)!)}</span>
              </Show>
              <span class="bw-score-word">
                <b data-testid={gapLeads() ? "bw-head-nothing" : undefined}>{gapLeads() ? t("boardclock.head.against") : t("boardui.strip.left2050")}</b>
                <Show when={ifBuilt() === null} fallback={
                  <span class="bw-head-note bw-head-if">{tenths(ifBuilt()! - head()!.now) === 0
                    ? t("boardclock.head.ifBuiltTiny", { n: f1(ifBuilt()!) })
                    : t("boardclock.head.ifBuilt", { n: f1(ifBuilt()!), change: signed(ifBuilt()! - head()!.now) })}</span>
                }>
                  <Show when={gapLeads()} fallback={<>{sinceLine()}{nothingLine()}</>}>
                    <span class="bw-head-note" data-testid="bw-head-left">{t("boardclock.head.leftWas", { left: t("boardui.strip.left2050"), now: f1(head()!.now), start: f1(head()!.start) })}</span>
                  </Show>
                </Show>
              </span>
            </span>
          </Tooltip>
        </div>
      </Show>
      <Tooltip heading={t("boardui.strip.backersTip")} content={[
        t("boardui.targets.why", { at: formatNum(p4(model).backsAt) }),
        t("boardclock.backers.tip", { year: model.game.first_year + ruleParamOf(model, "P3", "years", 8) }),
        passedSoon() ? t("boardclock.backers.passedTip", { list: listOf(passedSoon()!.councils.map((c) => councilName(model, c))), year: passedSoon()!.year }) : "",
      ].filter(Boolean).join(" ")}>
        {/* "fell" marks a chip that needs you: backing fell, passed over is coming, or held now you would lose */}
        <button type="button" class="bw-backers" classList={{ fell: !!fall() || !!lever() || !!passedSoon() }} onClick={() => game.setColourBy("backing")} data-testid="bw-backers">
          <span class="figure-big">{backers()}</span>
          <span class="bw-backers-word">
            <span>{t("boardui.strip.backers", { of: model.game.councils.length })}</span>
            {/* one note, so the strip keeps its height: what to build when you would lose, else passed over coming, else why backing fell */}
            <Show when={lever()} fallback={
              <Show when={passedSoon()} fallback={<Show when={fall()}>{(f) => <span class="bw-backers-why" data-testid="bw-backers-why">{fallWords(f())}</span>}</Show>}>
                {(p) => <span class="bw-backers-why" data-testid="bw-backers-passed">{passedWords(p())}</span>}
              </Show>
            }>
              {(l) => <span class="bw-backers-why" data-testid="bw-backers-lever">{t("boardclock.backers.lever", { project: projectName(model, l().build.project), council: councilName(model, l().code) })}</span>}
            </Show>
          </span>
        </button>
      </Tooltip>
      <LangToggle class="bw-lang" />
    </header>
  );
}
