/**
 * Marks drawn over the paper map (16.2.3 and 16.3.3), so the map carries the story: one ring for
 * each site with builds under way, filling a quarter turn for each quarter of the soonest build, a
 * count when there are more, and the season it opens beside it; an up or down mark on a council
 * on the rise or slipping; what finished or landed in the step that has just run (a finished build
 * ripples once, so the payoff is felt); and the year's
 * biggest changes (the ticker's year lines) on the councils they happened in, for a year.
 * Positions come from the map's own projection and follow it when it zooms or resizes; the words
 * are laid out so none print over another (markLayout.ts). Marks change only when a step runs.
 *
 * At Wales zoom on a board in groups (`wales`, ./mapDensity.ts) a council carries one small mark at
 * most, the most important of what happened there, with its words in its tip and the ticker; build
 * rings and momentum marks wait for group zoom.
 */
import { createMemo, For, Show, type Accessor, type JSX } from "solid-js";
import { t } from "./lang";
import type { PaperMap } from "../../map";
import type { BoardModel, CouncilCode, ProjectState, Site } from "../engine/api";
import { stepsOf } from "../engine/api";
import { useGame } from "./game";
import { oneMarkEach, placeMarks, MARK_PX, type WalesMark } from "./mapDensity";
import { groupBy, HEIGHT, layoutSlips, widthOf, type Slip } from "./markLayout";
import { clearSpots } from "../../map/clearSpots";
import { isMeasure } from "./measureColours";
import { councilName, measureName, projectName, signed, tx, whenWords } from "./words";
import { payoffWords } from "./payoff";

const RING_R = 9;
/** A momentum mark's box, in px (its triangle is 16 across). */
const TIP_PX = 18;

/** Host pixels of a site: a council's label point, or the middle of its rail link. */
function siteAt(model: BoardModel, map: PaperMap, site: Site): [number, number] | null {
  if (site.council !== undefined) return map.anchorOf(site.council);
  const l = model.links.find((x) => x.id === site.link);
  const a = model.councils.find((c) => c.code === l?.from), b = model.councils.find((c) => c.code === l?.to);
  if (!a || !b) return null;
  return map.project((a.centre[0] + b.centre[0]) / 2, (a.centre[1] + b.centre[1]) / 2);
}

/** A ring's filled arc, from twelve o'clock, as an SVG path. */
function arc(r: number, share: number): string {
  if (share >= 0.999) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`;
  const a = share * 2 * Math.PI;
  const x = r * Math.sin(a), y = -r * Math.cos(a);
  return `M0 ${-r}A${r} ${r} 0 ${share > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

interface Ring { id: string; x: number; y: number; share: number; keystone: boolean; count: number; label: string; title: string }
type SlipKind = "ring" | "news" | "event" | "up" | "down";

export function MapMarks(props: { map: Accessor<PaperMap | null>; view: Accessor<number>; moving?: Accessor<boolean>; wales?: Accessor<boolean> }): JSX.Element {
  const game = useGame();
  const model = game.model;
  const wales = () => !!props.wales?.();

  /** What the map prints under the marks (names, houses, stitches), so the marks keep clear of it. */
  const taken = createMemo(() => {
    props.view();
    game.state();
    return props.map()?.takenBoxes() ?? [];
  });

  /** One ring per site: the soonest build there leads, the rest are counted. */
  const rawRings = createMemo<Ring[]>(() => {
    props.view();
    const m = props.map(), s = game.state();
    if (!m || !s || wales()) return [];
    const building = s.projects.filter((p) => p.status === "building").sort((a, b) => a.readyStep - b.readyStep);
    return groupBy(building, (p: ProjectState) => p.site.council ?? p.site.link ?? "").flatMap((group) => {
      const p = group[0]!;
      const at = siteAt(model, m, p.site);
      if (!at) return [];
      const span = Math.max(1, p.readyStep + 1 - p.startedStep);
      // whole quarters: the ring moves a quarter turn for each quarter of the build
      const share = Math.max(0, Math.floor(((s.step - p.startedStep) / span) * 4) / 4);
      const keystone = group.some((x) => !!model.projects.find((d) => d.id === x.project)?.keystone);
      const title = group.map((x) => t("boardui.map.ring", { name: projectName(model, x.project), when: whenWords(model, x.readyStep + 1) })).join(". ");
      return [{ id: p.id, x: at[0], y: at[1] + 22, share, keystone, count: group.length, label: whenWords(model, p.readyStep + 1, true), title }];
    });
  });

  const rawTips = createMemo(() => {
    props.view();
    const m = props.map(), s = game.state();
    if (!m || !s || wales()) return [];
    return model.game.councils.flatMap((code) => {
      const mo = s.councils[code]?.momentum;
      const at = m.anchorOf(code);
      return mo && mo !== "steady" && at ? [{ code, mo, x: at[0], y: at[1] - 20 }] : [];
    });
  });

  /** Rings and momentum marks, each where it asks to sit or as near as it fits, clear of each other and of the map's print. */
  const placed = createMemo(() => {
    const rs = rawRings(), ts = rawTips();
    const ringPx = (r: Ring) => 2 * (r.keystone ? RING_R + 3 : RING_R) + 4;
    const spots = clearSpots([...rs.map((r) => ({ x: r.x, y: r.y, w: ringPx(r), h: ringPx(r) })), ...ts.map((m) => ({ x: m.x, y: m.y, w: TIP_PX, h: TIP_PX }))], taken(), { gap: 2, within: props.map()?.clearBox() });
    return {
      rings: rs.map((r, i) => ({ ...r, x: spots[i]!.x, y: spots[i]!.y, from: Math.hypot(spots[i]!.x - r.x, spots[i]!.y - r.y) > 14 ? [r.x, r.y - 22] as const : null })),
      tips: ts.map((m, i) => ({ ...m, x: spots[rs.length + i]!.x, y: spots[rs.length + i]!.y })),
      boxes: spots.map((p) => p.box),
    };
  });
  const rings = () => placed().rings;
  const tips = () => placed().tips;

  /**
   * The words on the map: what finished and landed in the step that has just run, the year's
   * biggest changes on the councils they happened in (the same lines as the ticker), and each
   * ring's season. Laid out so that none overlap.
   */
  const slips = createMemo(() => {
    props.view();
    const m = props.map(), s = game.state();
    if (!m || !s || wales()) return [];
    const out: (Slip & { kind: SlipKind; measure?: string })[] = [];
    const r = game.clock.last();
    if (r && r.step === s.step - 1) {
      for (const id of r.finished) {
        const p = s.projects.find((x) => x.id === id);
        const at = p ? siteAt(model, m, p.site) : null;
        if (p && at) out.push({ key: `f${id}`, x: at[0], y: at[1] - 46, centre: true, up: true, rank: 1, kind: "news", text: t("boardui.map.finished", { project: projectName(model, p.project) }) });
      }
      for (const e of r.events) {
        const code: CouncilCode | undefined = e.councils[0];
        const at = code ? m.anchorOf(code) : null;
        if (at) out.push({ key: `e${e.event}`, x: at[0], y: at[1] - 46, centre: true, up: true, rank: 0, kind: "event", text: tx(model.events.find((x) => x.id === e.event)?.name) });
      }
    }
    const year = stepsOf(model, 1);
    const lines = game.clock.ticker().filter((l) => l.kind === "year" && l.step > s.step - 1 - year);
    const latest = lines.length ? Math.max(...lines.map((l) => l.step)) : -1;
    for (const l of lines) {
      if (l.kind !== "year" || l.step !== latest || !l.line.council) continue;
      const at = m.anchorOf(l.line.council);
      if (at) out.push({ key: `y${l.id}`, x: at[0], y: at[1] - 46, centre: true, up: true, rank: 0, kind: l.line.delta >= 0 ? "up" : "down", text: `${measureName(model, l.line.quantity)} ${signed(l.line.delta)}`, measure: l.line.quantity });
    }
    const kinds = new Map(out.map((x) => [x.key, x.kind]));
    const measures = new Map(out.map((x) => [x.key, x.measure]));
    const news = layoutSlips(out, [...taken(), ...placed().boxes]).map((p) => ({ ...p, kind: kinds.get(p.key)!, measure: measures.get(p.key) }));
    // each ring's season beside it, on whichever side is clear (src/map/clearSpots.ts)
    const rs = rings();
    const at = clearSpots(rs.map((g) => ({ x: g.x, y: g.y, w: widthOf(g.label), h: HEIGHT, dx: widthOf(g.label) / 2 + (g.keystone ? 15 : 12), dy: 0 })), [...taken(), ...placed().boxes, ...news.map((n) => n.box)], { gap: 2, within: props.map()?.clearBox() });
    const years = rs.map((g, i) => ({ key: `r${g.id}`, x: at[i]!.box[0], y: at[i]!.box[1], rank: 2, text: g.label, box: at[i]!.box, kind: "ring" as SlipKind, measure: undefined }));
    return [...news, ...years];
  });

  /** At Wales zoom: the same news as the slips, one small mark a council, its words in the tip. */
  const marks = createMemo(() => {
    props.view();
    const m = props.map(), s = game.state();
    if (!m || !s || !wales()) return [];
    const out: WalesMark[] = [];
    const at = (code: CouncilCode | null | undefined) => (code ? m.anchorOf(code) : null);
    const r = game.clock.last();
    if (r && r.step === s.step - 1) {
      for (const id of r.finished) {
        const p = s.projects.find((x) => x.id === id);
        const code = p ? (p.site.council ?? model.links.find((l) => l.id === p.site.link)?.from) : undefined;
        const xy = at(code);
        if (p && code && xy) out.push({ council: code, kind: "finished", x: xy[0], y: xy[1] + 12, title: `${t("boardui.map.finished", { project: projectName(model, p.project) })} ${payoffWords(model, s, code)}`.trim() });
      }
      for (const e of r.events) {
        const xy = at(e.councils[0]);
        if (xy) out.push({ council: e.councils[0]!, kind: "event", x: xy[0], y: xy[1] + 12, title: tx(model.events.find((x) => x.id === e.event)?.name) });
      }
    }
    const year = stepsOf(model, 1);
    const lines = game.clock.ticker().filter((l) => l.kind === "year" && l.step > s.step - 1 - year);
    const latest = lines.length ? Math.max(...lines.map((l) => l.step)) : -1;
    for (const l of lines) {
      if (l.kind !== "year" || l.step !== latest || !l.line.council) continue;
      const xy = at(l.line.council);
      if (xy) out.push({ council: l.line.council, kind: l.line.delta >= 0 ? "up" : "down", x: xy[0], y: xy[1] + 12, title: `${councilName(model, l.line.council)}: ${measureName(model, l.line.quantity)} ${signed(l.line.delta)}` });
    }
    // a council with a warned event already carries the map's warning circle: that is its one mark
    const warned = new Set((game.forecast()?.warnings ?? []).map((w) => w.councils[0]));
    return placeMarks(oneMarkEach(out.filter((x) => model.game.councils.includes(x.council) && !warned.has(x.council))), taken());
  });

  return (
    <div class="bw-marks" classList={{ moving: !!props.moving?.() }} aria-hidden="true">
      <svg class="bw-marks-svg">
        {/* a ring moved off its site to keep clear keeps a fine thread back to it */}
        <For each={rings().filter((r) => r.from)}>
          {(r) => <line class="bw-ring-lead" x1={r.from![0]} y1={r.from![1]} x2={r.x} y2={r.y} />}
        </For>
        <For each={rings()}>
          {(r) => (
            <g transform={`translate(${r.x} ${r.y})`} class="bw-ring" classList={{ keystone: r.keystone }}>
              <title>{r.title}</title>
              <circle r={r.keystone ? RING_R + 3 : RING_R} class="bw-ring-track" />
              <path d={arc(r.keystone ? RING_R + 3 : RING_R, r.share)} class="bw-ring-fill" />
              <Show when={r.count > 1}><text class="bw-ring-count" text-anchor="middle" dy="0.35em">{r.count}</text></Show>
            </g>
          )}
        </For>
        <For each={marks()}>
          {(w) => (
            <g transform={`translate(${w.x} ${w.y})`} class={`bw-wmark ${w.kind}`} data-council={w.council}>
              <title>{w.title}</title>
              <circle r={MARK_PX / 2} />
              {/* a build that has started working ripples out once (styles/marks.css, still under reduced motion) */}
              <Show when={w.kind === "finished"}><circle r={MARK_PX / 2} class="bw-payoff-ring" /></Show>
              <path d={w.kind === "up" ? "M-4 2.5 0 -3.5 4 2.5Z" : w.kind === "down" ? "M-4 -2.5 0 3.5 4 -2.5Z" : w.kind === "event" ? "M-0.9 -4h1.8v4.6h-1.8zM-0.9 2h1.8v1.8h-1.8z" : "M-3.5 0h7M0 -3.5v7"} />
            </g>
          )}
        </For>
        <For each={tips()}>
          {(m) => (
            <g transform={`translate(${m.x} ${m.y})`} class={`bw-tip-mark ${m.mo}`}>
              <title>{t(`boardui.momentum.${m.mo}`, { council: councilName(model, m.code) })}</title>
              <path d={m.mo === "rising" ? "M-8 5 0 -8 8 5Z" : "M-8 -5 0 8 8 -5Z"} />
            </g>
          )}
        </For>
      </svg>
      <For each={slips()}>
        {(n) => (
          <span
            class={n.kind === "ring" ? "bw-ring-year small data" : `bw-news bw-news-${n.kind} small`}
            classList={{ event: n.kind === "event", payoff: n.key.startsWith("f"), "m-ink": isMeasure(n.measure) }}
            data-measure={isMeasure(n.measure) ? n.measure : undefined}
            style={{ left: `${n.box[0]}px`, top: `${n.box[1]}px` }}
          >{n.text}</span>
        )}
      </For>
    </div>
  );
}
