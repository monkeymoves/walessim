/**
 * The next election, council by council (the games critic's one change, playtest 10): held now
 * you would win or lose, which councils to bring round to win (or win well), and which to keep.
 * Each council is a button that opens it on the map. Read from `electionTargets` (pure, tested).
 * Each council to bring round also names its one best build, the council panel's lever, and opens
 * its build menu (cold playtest 11 recheck, blocker 1: players lost with no lever in sight).
 */
import { createMemo, For, Show, type JSX } from "solid-js";
import { formatNum, t, tn } from "./lang";
import type { ElectionTargets, TargetCouncil } from "./electionTargets";
import { p4 } from "./electionTargets";
import { useGame } from "./game";
import { bestBuild, type BestBuild } from "./backingHolds";
import { backingShown, councilName, justUnder, num, projectName } from "./words";
import { peopleShown } from "./lawCost";

const pct = (share: number): string => formatNum(share * 100, { maximumFractionDigits: 0 });

/**
 * A gap to the line at one decimal, so it adds up with the backing shown beside it (`backingShown`
 * cuts down): short of the line rounds up and is never "0"; above the line cuts down.
 */
export const gapShown = (gap: number, keep = false): number =>
  keep ? Math.floor(gap * 10 + 1e-6) / 10 : Math.max(0.1, Math.ceil(gap * 10 - 1e-6) / 10);

export function TargetsCard(props: { targets: ElectionTargets; onLook?: () => void }): JSX.Element {
  const game = useGame();
  const model = game.model;
  const tg = () => props.targets;
  const look = (code: string) => { props.onLook?.(); game.setSelected(code); };
  const build = (code: string) => { look(code); game.setSheet("build"); };
  const at = () => p4(model).backsAt;
  const Row = (p: { c: TargetCouncil; keep?: boolean }) => {
    const best = createMemo((): BestBuild | null => (p.keep ? null : bestBuild(model, game.state()!, p.c.code)));
    // just under the line, and one working build there would carry it over: say so, not "needs 0.1 more"
    const tips = () => !!best() && justUnder(p.c.backing, at()) && best()!.points >= p.c.gap;
    const vars = () => ({ council: councilName(model, p.c.code), n: num(backingShown(p.c.backing)), gap: num(gapShown(p.c.gap, p.keep)), people: pct(p.c.share), at: num(at()) });
    return (
      <li>
        <button type="button" class="bw-target-look" onClick={() => look(p.c.code)} data-testid="bw-target">
          {tips() ? t("boardclock.targets.justUnder", vars())
            : t(p.keep ? (gapShown(p.c.gap, true) > 0 ? "boardui.targets.keep" : "boardui.targets.keepOn") : "boardui.targets.need", vars())}
        </button>
        <Show when={best()}>
          {(b) => (
            <div>
              <button type="button" class="bw-target-look" onClick={() => build(p.c.code)} data-testid="bw-target-build">
                {t(b().cost > 0 ? "boardclock.targets.build" : "boardclock.targets.buildFree", { project: projectName(model, b().project), cost: tn("boardui.respond.cost", b().cost), points: num(b().points) })}
              </button>
            </div>
          )}
        </Show>
      </li>
    );
  };
  const hold = () => tg().hold.slice(0, 2);
  /** Councils for a strong win beyond those named to win, while the win itself is close (two councils or fewer). */
  const wellMore = () => ((tg().win?.length ?? 3) <= 2 ? (tg().well ?? []).filter((c) => !tg().win?.some((w) => w.code === c.code)).slice(0, 3) : []);
  return (
    <section class="bw-targets" aria-labelledby="bw-targets-title" data-testid="bw-targets">
      <h4 class="label" id="bw-targets-title">{t("boardui.targets.title", { year: tg().year })}</h4>
      <p class="small">{t(`boardui.targets.now.${tg().result}`, { people: num(peopleShown(model, tg().peopleShare, tg().result)) })}</p>
      <Show when={tg().win === null}><p class="small">{t("boardui.targets.none")}</p></Show>
      <Show when={tg().win?.length}>
        <p class="small bw-targets-head">{t("boardui.targets.winHead")}</p>
        <ul class="bw-targets-list"><For each={tg().win!}>{(c) => <Row c={c} />}</For></ul>
      </Show>
      <Show when={hold().length}>
        <p class="small bw-targets-head">{t(`boardui.targets.holdHead.${tg().result === "strong_win" ? "strong_win" : "win"}`)}</p>
        <ul class="bw-targets-list"><For each={hold()}>{(c) => <Row c={c} keep />}</For></ul>
      </Show>
      <Show when={wellMore().length}>
        <p class="small bw-targets-head">{t(tg().win?.length ? "boardui.targets.wellTooHead" : "boardui.targets.wellHead")}</p>
        <ul class="bw-targets-list"><For each={wellMore()}>{(c) => <Row c={c} />}</For></ul>
      </Show>
      <p class="small bw-honest">{t("boardui.targets.why", { at: num(at()) })}</p>
    </section>
  );
}
