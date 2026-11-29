// The key beside a place map (Luke's notes, item 7): what each mark on the map is, each drawn by
// the map's own glyph (src/map/placeKey.ts), so the key and the map always match.
import { For, onMount, type JSX } from "solid-js";
import { t } from "../../i18n";
import { drawKeySwatch, keyItems, readPalette, type KeyItem, type PlaceData } from "../../map";

const W = 30, H = 24;
/** How wide the key is; the map keeps this much clear on its left while a place is open (MapStage). */
export const PLACE_KEY_PX = 178;

function Swatch(props: { item: KeyItem }): JSX.Element {
  let cv!: HTMLCanvasElement;
  onMount(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    drawKeySwatch(ctx, props.item, readPalette(cv), W, H);
  });
  return <canvas ref={cv} class="pl-key-swatch" style={{ width: `${W}px`, height: `${H}px` }} aria-hidden="true" />;
}

export function PlaceKey(props: { data: PlaceData; numbered: "tip" | "choice" }): JSX.Element {
  return (
    <section class="pl-key sheet" style={{ width: `${PLACE_KEY_PX}px` }} aria-label={t("boardui.map.key.title")}>
      <h3 class="label">{t("boardui.map.key.title")}</h3>
      <ul>
        <For each={keyItems(props.data, props.numbered)}>
          {(item) => <li><Swatch item={item} /><span class="small">{t(`boardui.map.key.${item}`)}</span></li>}
        </For>
      </ul>
    </section>
  );
}
