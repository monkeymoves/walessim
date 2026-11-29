/**
 * A council drawn close for a place visit: its outline, its towns and, for the Rhondda, its
 * numbered tips. Names and marks are sized in screen pixels whatever the council's size (a mark is
 * a 24 pixel target, a name 12 pixel type), names that would print over each other are dropped,
 * and the marks are laid clear of the names and of each other by the map's own rule
 * (src/map/clearSpots.ts), with a leader line back to the real spot (Luke's notes, item 7). The
 * outline and towns are the national geography's; nothing here is bespoke map data.
 */
import { createMemo, createSignal, For, onCleanup, onMount, Show, type JSX } from "solid-js";
import { lang, t } from "../lang";
import { geo } from "../../../ui/shell/model";
import { clearSpots } from "../../../map/clearSpots";
import { clearLabels, textBox, type Box } from "../../../map/declutter";

/** A numbered mark on the close map: shade 1 to 3 (light to dark), clickable. */
export interface CloseMark { id: string; x: number; y: number; n: number; shade: 1 | 2 | 3; picked: boolean; onClick: () => void }

/** Screen sizes, in px: a mark's side (a click target), a name's type, a town's square. */
const MARK_PX = 24, NAME_PX = 12, TOWN_PX = 6;

/**
 * `focus` is the place's English name: a town it names ("Rhyl", "Bethesda and Dyffryn Ogwen") is
 * named first, in bold, so the place itself is never the name dropped.
 */
export function CouncilClose(props: { code: string; label: string; focus?: string; marks?: CloseMark[] }): JSX.Element {
  const la = createMemo(() => geo()?.las.find((x) => x.code === props.code));
  const box = createMemo(() => {
    const pts = la()?.rings.flat() ?? [];
    if (!pts.length) return { x: 0, y: 0, w: 100, h: 100 };
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    // room round the outline for a name or a mark at its edge, more for a bigger council
    const pad = 1.5 + 0.04 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad };
  });
  const d = () => (la()?.rings ?? []).map((r) => r.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("") + "Z").join("");

  // km per screen pixel, from the drawn size (the outline is fitted whole, so the tighter side rules)
  let svg!: SVGSVGElement;
  const [kpp, setKpp] = createSignal(0);
  onMount(() => {
    const measure = () => { const r = svg.getBoundingClientRect(); if (r.width && r.height) setKpp(Math.max(box().w / r.width, box().h / r.height)); };
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    measure();
    onCleanup(() => ro.disconnect());
  });
  const k = () => kpp() || box().w / 440;

  /**
   * The towns inside the box, and which keep their names: the place's own town first, then cities,
   * none over another's name or square, none cut by the frame. A name that would run off the right
   * edge sits to the left.
   */
  const towns = createMemo(() => {
    const b = box(), u = k(), focus = (props.focus ?? "").toLowerCase();
    const own = (tw: { en: string }) => tw.en.length > 2 && focus.includes(tw.en.toLowerCase());
    const list = (geo()?.towns ?? []).filter((tw) => tw.x >= b.x && tw.x <= b.x + b.w && tw.y >= b.y && tw.y <= b.y + b.h)
      .sort((p, q) => Number(own(q)) - Number(own(p)) || Number(q.kind === "city") - Number(p.kind === "city"));
    const half = (TOWN_PX / 2 + 1) * u;
    const placed = list.map((tw, i) => {
      const name = lang() === "cy" ? tw.cy || tw.en : tw.en, w = name.length * NAME_PX * 0.56 * u, y = tw.y + 4 * u;
      const left = tw.x + 7 * u + w > b.x + b.w;
      const x = left ? tw.x - 7 * u : tw.x + 7 * u, anchor: "start" | "end" = left ? "end" : "start";
      return { ...tw, name, lx: x, ly: y, anchor, mine: own(tw), label: { box: textBox(x, y, w, NAME_PX * u, anchor, 2 * u), own: i, always: own(tw) }, square: { box: [tw.x - half, tw.y - half, tw.x + half, tw.y + half] as Box, owner: i } };
    });
    // a name the frame's top or bottom would cut is dropped too; its square stays
    const fits = (p: (typeof placed)[number]) => p.mine || (p.label.box[1] >= b.y && p.label.box[3] <= b.y + b.h);
    const clear = clearLabels(placed.map((p) => p.label), placed.map((p) => p.square));
    const kept = new Set([...clear].filter((i) => fits(placed[i]!)));
    return { list: placed.map((p, i) => ({ ...p, shown: kept.has(i) })), taken: [...placed.filter((_, i) => kept.has(i)).map((p) => p.label.box), ...placed.map((p) => p.square.box)] };
  });

  /** Each mark's tag, clear of the names and of the other marks. */
  const marks = createMemo(() => {
    const ms = props.marks ?? [], u = k(), b = box();
    const spots = clearSpots(ms.map((m) => ({ x: m.x, y: m.y, w: MARK_PX * u, h: MARK_PX * u, dx: 14 * u, dy: -14 * u })), towns().taken, { gap: 3 * u, dot: 8 * u, within: [b.x, b.y, b.x + b.w, b.y + b.h] });
    return ms.map((m, i) => ({ ...m, tx: spots[i]!.x, ty: spots[i]!.y }));
  });

  return (
    <figure class="bp-close-wrap">
      <svg ref={svg} class="bp-close" viewBox={`${box().x} ${box().y} ${box().w} ${box().h}`} role="img" aria-label={props.label} preserveAspectRatio="xMidYMid meet">
        <path d={d()} class="bp-close-la" fill-rule="evenodd" stroke-width={1.5 * k()} />
        {/* leader lines and real spots first, then the towns over them, then the tags on top */}
        <For each={marks()}>
          {(m) => (
            <g class="bp-mark-lead" aria-hidden="true">
              <line x1={m.x} y1={m.y} x2={m.tx} y2={m.ty} stroke-width={k()} />
              <circle cx={m.x} cy={m.y} r={2.5 * k()} />
            </g>
          )}
        </For>
        <For each={towns().list}>
          {(tw) => (
            <g class="bp-close-town" classList={{ mine: tw.mine }} aria-hidden="true">
              <rect x={tw.x - (TOWN_PX / 2) * k()} y={tw.y - (TOWN_PX / 2) * k()} width={TOWN_PX * k()} height={TOWN_PX * k()} />
              <Show when={tw.shown}><text x={tw.lx} y={tw.ly} text-anchor={tw.anchor} font-size={String(NAME_PX * k())}>{tw.name}</text></Show>
            </g>
          )}
        </For>
        <For each={marks()}>
          {(m) => (
            <g class={`bp-mark shade-${m.shade}`} classList={{ picked: m.picked }} onClick={() => m.onClick()} aria-hidden="true" data-testid="bp-mark">
              <circle class="bp-mark-tag" cx={m.tx} cy={m.ty} r={(MARK_PX / 2) * k()} stroke-width={(m.picked ? 2.5 : 1.2) * k()} stroke-dasharray={m.picked ? `${3 * k()} ${2 * k()}` : undefined} />
              <text x={m.tx} y={m.ty} dy="0.35em" text-anchor="middle" font-size={String(13 * k())}>{m.n}</text>
            </g>
          )}
        </For>
      </svg>
      <Show when={props.marks?.length}>
        <figcaption class="bp-close-key small" aria-label={t("boardui.map.key.title")}>
          <span class="bp-key-item"><svg viewBox="-12 -12 24 24" class="bp-key-mark shade-1" aria-hidden="true"><circle class="bp-mark-tag" r="11" /><text dy="0.35em" text-anchor="middle" font-size="13">1</text></svg>{t("boardui.map.key.numbered")}</span>
          <For each={[1, 2, 3] as const}>
            {(n) => <span class="bp-key-item"><svg viewBox="-12 -12 24 24" class={`bp-key-mark shade-${n}`} aria-hidden="true"><circle class="bp-mark-tag" r="11" /></svg>{t(`boardend.rhondda.risk${n}`)}</span>}
          </For>
        </figcaption>
      </Show>
    </figure>
  );
}
