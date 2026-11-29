// A tab from before a deploy is told to reload, never to start a new game (staleBuild.ts).
import { describe, expect, it } from "vitest";
import { isStaleBuild } from "./staleBuild";

describe("an error from an older build", () => {
  it("is told apart from a real fault, in each browser's words", () => {
    expect(isStaleBuild("Failed to fetch dynamically imported module: https://etifeddiaeth.web.app/assets/end-DRBnRDXx.js")).toBe(true);
    expect(isStaleBuild("Importing a module script failed.")).toBe(true);
    expect(isStaleBuild("error loading dynamically imported module")).toBe(true);
    expect(isStaleBuild("Cannot read properties of undefined (reading 'backing')")).toBe(false);
  });
});
