/**
 * The build menu (v2-board.md sections 5 and 11.4): opens from a council, projects grouped by
 * branch and tier, locked ones shown with what they need. Hover or focus previews on the map (the
 * links its effect travels light up) and on the council's bars. Each project is a ticket on the
 * stock of its branch, so a glance says which branch it feeds.
 *
 * Playtest 9: each branch lists its own builds by step, then "After the keystone" (the legacy
 * project, which needs the keystone, so it never reads as one of the projects that open it), then
 * "Already here" (upgrades, apart from new builds). The road at the head of each branch names the
 * next gate exactly and says whether its keystone can be built in this council, and if not, why.
 *
 * Cold playtest 11 ("a wall of about 28 cards"): "Best here" leads with at most three builds and
 * why (bestHere.ts). Every other build sits below under its branch, folded behind one button.
 * A build that starts is confirmed under the coins line: what, where and when it works.
 */
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { lang, Pair, t, tn } from "./lang";
import { CloseButton } from "../../ui/parts";
import { keystoneLastStep, mapGroupOf, type Action, type ActionOption, type ProjectDef } from "../engine/api";
import { blockerWords, buildBlockWords, startedWords } from "./blockers";
import { BranchRoad } from "./BranchRoad";
import { branchPath } from "./branchPath";
import { bestHere } from "./bestHere";
import { BuildTicket } from "./BuildTicket";
import { councilView, options } from "./engine";
import { useGame } from "./game";
import { councilName, tx, wholeCoins, whenWords } from "./words";

const key = (a: Action) => JSON.stringify(a);
const BRANCH_STOCK = ["buff", "green", "pink", "blue"];
// Outside the component: once a player asks for every build, the menu keeps showing them this session.
const [allShown, setAllShown] = createSignal(false);

export function BuildMenu(props: { code: string }): JSX.Element {
  const game = useGame();
  const model = game.model;
  const [open, setOpen] = createSignal<string | null>(null);
  const opts = createMemo(() => {
    const s = game.state();
    if (!s) return [];
    try { return options(model, s, props.code).filter((o) => o.action.kind === "build" || o.action.kind === "upgrade"); } catch (e) { console.warn(e); return []; }
  });
  const def = (o: ActionOption): ProjectDef | undefined => model.projects.find((p) => p.id === o.project);
  const best = createMemo(() => { const s = game.state(); return s ? bestHere(model, s, props.code) : []; });
  // a build in "Best here" has one home: it is not listed again under its branch
  const rest = createMemo(() => { const shown = new Set(best().map((b) => key(b.option.action))); return opts().filter((o) => !shown.has(key(o.action)) && !o.blockers.some((b) => b.kind === "max_level")); });
  const folded = () => best().length > 0 && !allShown();
  const stockOf = (o: ActionOption) => `var(--ticket-${BRANCH_STOCK[Math.max(0, model.branches.findIndex((b) => b.id === o.branch)) % 4]})`;
  const builds = (branch: string, tier: number) => rest().filter((o) => o.action.kind === "build" && o.branch === branch && o.tier === tier && !def(o)?.legacy_of);
  const legacy = (branch: string) => rest().filter((o) => o.action.kind === "build" && o.branch === branch && !!def(o)?.legacy_of);
  const upgrades = (branch: string) => rest().filter((o) => o.action.kind === "upgrade" && o.branch === branch);
  const view = createMemo(() => {
    const s = game.state();
    try { return s ? councilView(model, s, props.code) : null; } catch { return null; }
  });
  /** Whether this branch's keystone can be built in this council, once its step is open. */
  const keystoneHere = (branch: string): string | undefined => {
    const o = opts().find((x) => x.action.kind === "build" && x.branch === branch && x.tier === 3 && def(x)?.keystone);
    if (!o) return undefined;
    const name = councilName(model, props.code);
    if (o.allowed) return t("boardui.path.here.ready", { council: name, when: whenWords(model, keystoneLastStep(model)), years: def(o)!.build_years });
    return t("boardui.path.here.not", { council: name, why: o.blockers.map((b) => blockerWords(model, b, game.state() ?? undefined)).join(" ") });
  };
  /**
   * After a build, the card under the pointer must not preview itself just because the list moved
   * beneath a still mouse ("4 left if you build it" and "If you build it" bars straight after
   * building, playtest 10 should-fix 4). Previews wait until the pointer really moves.
   */
  const [quietAt, setQuietAt] = createSignal<[number, number] | null>(null);
  let lastPointer: [number, number] = [0, 0];
  const onMove = (e: PointerEvent) => {
    lastPointer = [e.clientX, e.clientY];
    const q = quietAt();
    if (q && Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 6) setQuietAt(null);
  };
  /** What the last press of a build button did: what it started, or why this ticket could not start. */
  const [started, setStarted] = createSignal("");
  const [refused, setRefused] = createSignal<{ id: string; why: string } | null>(null);
  const build = (o: ActionOption) => {
    const s = game.state();
    if (game.act(o.action)) { setStarted(startedWords(model, o, props.code)); setRefused(null); setQuietAt(lastPointer); setOpen(null); game.setHover(null); return; }
    // said beside the button, not in a strip at the foot of the menu or on the board after it closes
    setRefused({ id: key(o.action), why: (s && buildBlockWords(model, s, props.code, o.action)) || game.error() || t("boardui.block.notOffered") });
    game.setError(null);
  };
  const Tickets = (p: { list: ActionOption[]; label: string; why?: (o: ActionOption) => string }) => (
    <ol class="bw-tickets" aria-label={p.label} onPointerLeave={() => !open() && game.setHover(null)}>
      <For each={p.list}>
        {(o) => {
          const id = key(o.action);
          // a second click keeps the ticket open (playtest 11 final check: it closed under a slow second click); another ticket or Close closes it
          const toggle = () => { setOpen(id); game.setHover(o.action); };
          return <BuildTicket o={o} def={def(o)} here={props.code} best={p.why?.(o)} stock={p.why ? stockOf(o) : undefined} open={open() === id} refused={refused()?.id === id ? refused()!.why : undefined} quiet={quietAt() !== null} onToggle={toggle} onBuild={() => build(o)} />;
        }}
      </For>
    </ol>
  );

  const regionShare = model.rules.find((r) => r.id === "S5")?.params["share"]?.default ?? 0;
  return (
    <aside class="bw-build sheet-held" aria-labelledby="bw-build-title" data-testid="bw-build" data-needs-close="build" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => !open() && game.setHover(null)}>
      <header class="bw-build-head">
        <h2 class="t-2" id="bw-build-title">{t("boardui.build.title", { name: councilName(model, props.code) })}</h2>
        <CloseButton label={t("boardui.close")} onClick={() => { game.setSheet(null); game.setHover(null); }} />
      </header>
      <p class="small bw-build-coins">{tn("boardui.build.coins", wholeCoins(game.state()?.coins ?? 0))} {t("boardui.build.anyTime")}</p>
      {/* rule S5 (Luke's note 14): on All Wales a build is felt across its part of Wales */}
      <Show when={regionShare > 0 && mapGroupOf(model, props.code)}>
        {(g) => <p class="small" data-testid="bw-build-shares">{t("boardui.build.shares", { part: tx(model.game.map_groups.find((x) => x.id === g())?.name ?? ""), n: Math.round(regionShare * 100) })}</p>}
      </Show>
      {/* starter, bigger and keystone in one plain line where the player first meets them (playtest 10, should-fix 2) */}
      <Show when={started()}><p class="small bw-build-started" role="status" data-testid="bw-build-started">{started()}</p></Show>
      <p class="small bw-build-words">{t("boardui.build.words")}</p>
      <Show when={view()?.freshStart}><p class="small bw-fresh">{t("boardui.build.freshHead")}</p></Show>
      <div class="bw-build-scroll">
        <Show when={best().length}>
          <section class="bw-best" data-testid="bw-best">
            <h3 class="t-3 bw-branch-name">{t("boardui.build.best.head")}</h3>
            <Tickets list={best().map((b) => b.option)} label={t("boardui.build.best.head")} why={(o) => best().find((b) => b.option === o)?.why ?? ""} />
          </section>
          <Show when={rest().length}>
          <button type="button" class="bw-build-all" aria-expanded={!folded()} aria-controls="bw-build-rest" data-testid="bw-build-all" onClick={() => setAllShown(!allShown())}>
            {folded() ? tn("boardui.build.all", rest().length) : t("boardui.build.fewer")}
          </button>
          </Show>
        </Show>
        <div id="bw-build-rest">
          <Show when={!folded()}>
          <For each={model.branches}>
            {(b, bi) => (
              <section class="bw-branch" style={{ "--stock": `var(--ticket-${BRANCH_STOCK[bi() % 4]})` }}>
                <Pair single={lang() === "cy"} text={b.name} as="h3" class="t-3 bw-branch-name" />
                <p class="small bw-branch-note">{tx(b.note)}</p>
                <Show when={game.state()}>{(st) => <BranchRoad model={model} path={branchPath(model, st(), b)} state={st()} here={keystoneHere(b.id)} />}</Show>
                <For each={[1, 2, 3]}>
                  {(tier) => <Show when={builds(b.id, tier).length}><Tickets list={builds(b.id, tier)} label={t(`boardui.tierHead.${tier}`)} /></Show>}
                </For>
                <Show when={legacy(b.id).length}>
                  <h4 class="label bw-build-group">{t("boardui.build.afterKeystone")}</h4>
                  <Tickets list={legacy(b.id)} label={t("boardui.build.afterKeystone")} />
                </Show>
                <Show when={upgrades(b.id).length}>
                  <h4 class="label bw-build-group">{t("boardui.build.alreadyHere")}</h4>
                  <p class="small bw-build-groupnote">{t("boardui.build.alreadyHereNote")}</p>
                  <Tickets list={upgrades(b.id)} label={t("boardui.build.alreadyHere")} />
                </Show>
              </section>
            )}
          </For>
          </Show>
        </div>
      </div>
    </aside>
  );
}
