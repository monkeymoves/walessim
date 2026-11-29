/**
 * The map, large and central (v2-board.md section 3, 16.2.3): coloured by one measure at a time,
 * every working project stitched on it, builds under way as filling rings, councils on the rise
 * or slipping marked, the links as lines. While the clock runs, what travelled along a link in
 * the last step runs along it as a bead; paused, nothing moves. Hovering a project in the build
 * menu lights the links its effect would travel.
 *
 * On a board in groups (All Wales, v3-wales.md section 2) the group strip sits by the map, a chip
 * zooms to its part of Wales, and the sea or Escape comes back. At Wales zoom the map keeps to the
 * density rules of ./mapDensity.ts: one mark a council, rivers and the strongest commutes only, and
 * a council too small to click zooms to its group instead.
 */
import { createEffect, createMemo, createSignal, on, onCleanup, Show, type JSX } from "solid-js";
import { lang, t } from "./lang";
import type { HoverInfo, Marker, PaperMap, Stitch } from "../../map";
import type { MapLink } from "../../map/PaperMap";
import { MapView } from "../../ui/atlas/MapView";
import "../../ui/atlas/atlas.css";
import { TipSlip } from "../../ui/parts";
import { geo } from "../../ui/shell/model";
import type { BoardModel, ProjectState } from "../engine/api";
import { ColourKey } from "./ColourKey";
import { useGame } from "./game";
import { groupOf, groupsOf } from "./groups";
import { GroupStrip } from "./GroupStrip";
import { acrossKm, oneStitchEach, tooSmallToPick } from "./mapDensity";
import { MapMarks } from "./MapMarks";
import { backsAtOf, lensFor, linksFor } from "./mapLinks";
import { backingShown, measureName, num, outOf10, tx } from "./words";

/** Where a working project sits on the map: its council, or the middle of its link. */
function stitchOf(model: BoardModel, p: Pick<ProjectState, "id" | "project" | "site" | "status">): Stitch | null {
  const def = model.projects.find((d) => d.id === p.project);
  const kind = def?.tags.includes("tips") ? "made-safe" : def?.tags.includes("nature") ? "planted" : "built";
  if (p.site.council !== undefined) return { id: p.id, at: { la: p.site.council }, kind };
  const l = model.links.find((x) => x.id === p.site.link);
  const a = model.councils.find((c) => c.code === l?.from), b = model.councils.find((c) => c.code === l?.to);
  if (!a || !b) return null;
  return { id: p.id, at: { x: (a.centre[0] + b.centre[0]) / 2, y: (a.centre[1] + b.centre[1]) / 2 }, kind };
}

/** Councils one link away, for framing a selection; on a board in groups, only those in its group (a river up to Powys would frame all Wales). */
function neighbours(model: BoardModel, code: string): string[] {
  const near = groupOf(model, code)?.councils ?? model.game.councils;
  return [...new Set(model.links.filter((l) => l.from === code || l.to === code).map((l) => (l.from === code ? l.to : l.from)))].filter((c) => near.includes(c));
}

export function MapStage(): JSX.Element {
  const game = useGame();
  const model = game.model;
  const [map, setMap] = createSignal<PaperMap | null>(null);
  const [hover, setHover] = createSignal<HoverInfo | null>(null);
  /** Bumped when the map's view changes (zoom, resize), so the marks follow it. */
  const [view, setView] = createSignal(0);
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** True while the map eases to a new view: the marks hide, so none shows at a stale place. */
  const [moving, setMoving] = createSignal(false);
  let viewTimer = 0;
  const bumpLater = (ms = 470) => {
    clearTimeout(viewTimer);
    if (ms >= 200) setMoving(true);
    viewTimer = window.setTimeout(() => { setView((n) => n + 1); setMoving(false); }, ms);
  };
  onCleanup(() => clearTimeout(viewTimer));
  const rightPad = () => (window.innerWidth <= 1360 ? 356 : 392);
  /** The board reads in groups: the strip sits down the map's left, so Wales starts after it. */
  const grouped = groupsOf(model).length > 0;
  const leftPad = () => (game.sheet() === "build" ? 470 : grouped ? 236 : 40);
  /**
   * A board in groups is tall (All Wales): keep its south coast clear of the ticker's slips, which
   * sit over the foot of the map (styles/timeline.css `.bw-ticker`, three lines at most).
   */
  const bottomPad = grouped ? 124 : 4;
  /** Wales zoom: a board in groups, seen whole (./mapDensity.ts). */
  const walesZoom = () => grouped && !game.focusGroup() && !game.selected();
  /** Each council's size across, in km, from the map's own outlines. */
  const across = createMemo(() => {
    const m = map();
    return m ? new Map(model.game.councils.map((c) => [c, acrossKm((m.index.byCode.get(c)?.la.rings ?? []) as number[][][])])) : new Map<string, number>();
  });
  const pxPerKm = (m: PaperMap) => m.project(1, 0)[0] - m.project(0, 0)[0];
  /** At Wales zoom, a council too small to click: the click zooms to its group. */
  const zoomsToGroup = (m: PaperMap, code: string): string | null => {
    if (!walesZoom()) return null;
    const g = groupOf(model, code);
    return g && tooSmallToPick(across().get(code) ?? Infinity, pxPerKm(m)) ? g.id : null;
  };

  const onReady = (m: PaperMap) => {
    m.setLayers({ peaks: false, sites: false });
    m.setPadding({ left: leftPad(), right: rightPad(), top: 4, bottom: bottomPad });
    m.focusLas(model.game.councils);
    const offs = [
      m.on("hover", (_c, info) => setHover(info && model.game.councils.includes(info.code) ? info : null)),
      m.on("select", (code) => {
        if (game.screen() !== "board") return;
        const inPlay = code && model.game.councils.includes(code) ? code : null;
        // the sea comes back out: from a council to its group or the board, from a group to the board
        if (!inPlay) {
          if (game.selected()) game.setSelected(null);
          else game.setFocusGroup(null);
          return;
        }
        const group = zoomsToGroup(m, inPlay);
        if (group) { game.setFocusGroup(group); return; }
        game.setSelected(inPlay);
      }),
    ];
    const ro = new ResizeObserver(() => bumpLater(60));
    ro.observe(m.root);
    onCleanup(() => { offs.forEach((f) => f()); ro.disconnect(); });
    setMap(m);
    bumpLater(60);
  };

  // the colouring and the highlight of the councils in play
  createEffect(() => {
    const s = game.state(), m = map();
    if (!m || !s) return;
    m.setLens(lensFor(model, s, game.colourBy(), backsAtOf(model)));
    m.setHighlight(model.game.councils);
  });
  createEffect(() => map()?.setSelected(game.selected()));
  // keep the region clear of the build menu while it is open
  createEffect(on(() => game.sheet() === "build", () => { map()?.setPadding({ left: leftPad() }); bumpLater(); }, { defer: true }));

  // working projects as stitches (builds under way are rings, in MapMarks); warned events as dashed circles
  createEffect(() => {
    const s = game.state(), m = map();
    if (!m || !s) return;
    const stitches = s.projects.filter((p) => p.status !== "building").map((p) => stitchOf(model, p)).filter((x): x is Stitch => !!x);
    m.setStitches(walesZoom() ? oneStitchEach(stitches) : stitches);
    const warn = game.forecast()?.warnings ?? [];
    const markers: Marker[] = warn.flatMap((w) => w.councils.slice(0, 1).flatMap((code) => {
      const c = model.councils.find((x) => x.code === code);
      return c ? [{ id: `warn:${w.event}`, x: c.centre[0], y: c.centre[1], kind: "warning", size: 1.4 }] : [];
    }));
    m.setMarkers(markers);
  });

  // links: at rest, dimmed away from the selection, lit by a preview; beads only while the clock runs
  const pulsed = () => {
    if (reduced || !game.clock.running()) return null;
    const r = game.clock.last();
    if (!r || !r.flows.length) return null;
    return new Map(r.flows.map((f) => [f.link, f.from]));
  };
  createEffect(() => {
    const s = game.state(), m = map();
    if (!m || !s) return;
    const lit = [...(game.preview()?.links ?? []), ...(game.litLink() ? [game.litLink()!] : [])];
    const beads = pulsed();
    const p = beads ? game.clock.progress() : null;
    const links: MapLink[] = linksFor(model, s, game.selected(), lit, walesZoom()).map((l) => {
      const from = beads?.get(l.id);
      if (from === undefined || p === null) return l;
      const def = model.links.find((x) => x.id === l.id);
      return { ...l, state: l.state === "dim" ? "rest" : l.state, pulse: p, reverse: def?.from !== from };
    });
    m.setLinks(links);
  });

  // keep the selection in view: zoom to it, back out to its group or the board when cleared
  const groupCouncils = () => groupsOf(model).find((g) => g.id === game.focusGroup())?.councils ?? null;
  createEffect(on(() => [game.selected(), game.focusGroup()] as const, ([code]) => {
    map()?.focusLas(code ? [code, ...neighbours(model, code)] : groupCouncils() ?? model.game.councils);
    bumpLater();
  }, { defer: true }));

  const hoverValue = () => {
    const h = hover(), s = game.state();
    if (!h || !s) return "";
    const by = game.colourBy();
    const c = s.councils[h.code];
    const m = map();
    const g = m ? zoomsToGroup(m, h.code) : null;
    if (g) return t("boardui.groups.mapClick", { part: tx(groupsOf(model).find((x) => x.id === g)!.name) });
    if (!c || by === "none" || by === "behind") return t("boardui.map.click");
    if (by === "backing") return t("boardui.map.backing", { n: num(backingShown(c.backing)), at: num(backsAtOf(model)) });
    return `${measureName(model, by)}: ${outOf10(c.measures[by], s.step > 0)}`;
  };

  /** The wheel over the map never scrolls the page under it (cold playtest 11, must fix 11). */
  const holdWheel = (el: HTMLDivElement) => {
    const stop = (e: WheelEvent) => e.preventDefault();
    el.addEventListener("wheel", stop, { passive: false });
    onCleanup(() => el.removeEventListener("wheel", stop));
  };

  return (
    <div class="bw-mapstage" ref={holdWheel}>
      <MapView geo={geo()!} ariaLabel={t("boardui.map.aria")} onReady={onReady} class="bw-map">
        <MapMarks map={map} view={view} moving={moving} wales={walesZoom} />
      </MapView>
      <Show when={hover()}>
        <TipSlip heading={lang() === "cy" ? hover()!.cy : hover()!.en} class="maptip bw-maptip" style={{ left: `${hover()!.px + 14}px`, top: `${hover()!.py + 16}px` }}>
          {hoverValue()}
        </TipSlip>
      </Show>
      <ColourKey />
      <GroupStrip />
    </div>
  );
}
