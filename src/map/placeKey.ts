// The key beside a place map (Luke's notes, item 7): each kind of mark the place shows, drawn by the
// same glyph the map draws it with, so the key always matches the map. Only what this place has.
import type { Palette } from "./palette";
import { busStop, facilityGlyph, numberTag, routePill, stationTicket, TAG_PX, tagFont, tipMound } from "./glyphs";
import type { PlaceData } from "./types";

/** Every line a key can have, in the order a key lists them. */
export const KEY_ITEMS = ["numbered", "tip", "school", "chapel", "health", "institute", "other", "station", "rail", "bus", "stop", "flood"] as const;
export type KeyItem = (typeof KEY_ITEMS)[number];

/** The facility kinds each key line stands for (src/map/glyphs.ts `facilityGlyph`). */
const FACILITY: Record<string, KeyItem> = {
  school: "school", place_of_worship: "chapel", doctors: "health", clinic: "health", hospital: "health", institute: "institute",
};

/**
 * The key's lines for a place, in a fixed order: its numbered items first (coal tips, or the
 * choices in the list), then what the place has.
 */
export function keyItems(place: PlaceData, numbered: "tip" | "choice" | null): KeyItem[] {
  const has = new Set<KeyItem>();
  if (numbered) has.add("numbered");
  if (numbered === "tip") has.add("tip");
  for (const f of place.facilities ?? []) has.add(FACILITY[f.kind] ?? "other");
  if ((place.stations ?? []).some((s) => !s.kind || s.kind === "rail_station")) has.add("station");
  if ((place.rail ?? []).some((r) => r.status === "active")) has.add("rail");
  if (place.busRoutes?.length) has.add("bus");
  if (place.busStops?.length) has.add("stop");
  if (place.flood?.length) has.add("flood");
  return KEY_ITEMS.filter((k) => has.has(k));
}

/** The key draws the small building signs larger than the map does, so their shapes read. */
const KEY_SCALE = 2;

/** Draw one key line's mark, centred in a w by h box (css px). */
export function drawKeySwatch(ctx: CanvasRenderingContext2D, item: KeyItem, pal: Palette, w: number, h: number): void {
  const x = w / 2, y = h / 2;
  ctx.clearRect(0, 0, w, h);
  switch (item) {
    case "numbered": numberTag(ctx, x, y, [x - TAG_PX / 2, y - TAG_PX / 2, x + TAG_PX / 2, y + TAG_PX / 2], "1", pal.ink, null, tagFont(pal.fontSans)); break;
    case "tip": tipMound(ctx, x, y + 1, 7); break;
    case "school": facilityGlyph(ctx, "school", x, y + 3, pal, KEY_SCALE); break;
    case "chapel": facilityGlyph(ctx, "place_of_worship", x, y, pal, KEY_SCALE); break;
    case "health": facilityGlyph(ctx, "doctors", x, y, pal, KEY_SCALE); break;
    case "institute": facilityGlyph(ctx, "institute", x, y, pal, KEY_SCALE); break;
    case "other": facilityGlyph(ctx, "library", x, y, pal, KEY_SCALE); break;
    case "stop": busStop(ctx, x, y, 3); break;
    case "station": stationTicket(ctx, x, y, pal, 1.3); break;
    case "bus": routePill(ctx, x, y, "5", pal.bus[0] ?? pal.ink, `700 9.5px ${pal.fontSans}`); break;
    case "rail":
      ctx.save(); ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(w - 2, y); ctx.stroke();
      ctx.setLineDash([0.9, 3.2]); ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
      break;
    case "flood":
      // the map's flood zone: faint blue tracing with a fine hatch (src/map/place.ts)
      ctx.save(); ctx.beginPath(); ctx.rect(3, 4, w - 6, h - 8); ctx.clip();
      ctx.fillStyle = pal.placeFlood; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(60,110,150,.55)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = -h; i < w; i += 5) { ctx.moveTo(i, h); ctx.lineTo(i + h, 0); }
      ctx.stroke(); ctx.restore();
      break;
  }
}
