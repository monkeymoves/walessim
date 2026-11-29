import { describe, expect, it } from "vitest";
import { keyItems } from "./placeKey";
import type { PlaceData } from "./types";

const place = (p: Partial<PlaceData>): PlaceData => ({ bbox: { x0: 0, y0: 0, x1: 1, y1: 1 }, ...p }) as PlaceData;

describe("a place map's key", () => {
  it("lists only what the place shows, numbers first", () => {
    expect(keyItems(place({}), null)).toEqual([]);
    const p = place({
      facilities: [{ kind: "school", x: 0, y: 0 }, { kind: "clinic", x: 0, y: 0 }, { kind: "library", x: 0, y: 0 }] as PlaceData["facilities"],
      flood: [{ rings: [] }] as unknown as PlaceData["flood"],
    });
    expect(keyItems(p, "choice")).toEqual(["numbered", "school", "health", "other", "flood"]);
    expect(keyItems(p, "tip").slice(0, 2)).toEqual(["numbered", "tip"]);
  });
});
