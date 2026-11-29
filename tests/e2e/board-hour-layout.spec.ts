// Nothing covered or cut off (hour round): at 1280 by 800 and 1440 by 900 the folded build menu shows
// "Best here" with its first ticket whole and no note on how branches climb, and a held card in the
// lane hides the Next line rather than leaving its ends showing either side.
import { expect, test } from "@playwright/test";
import { freshBoard } from "./board-fresh";

for (const size of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  test(`folded build menu and a held card at ${size.width}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(size);
    await freshBoard(page, { go: "clock" });
    await page.locator(".bw-league-row").first().click();
    await page.getByTestId("bw-build-here").click();
    await expect(page.getByTestId("bw-build-all")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".bw-build-words")).toBeHidden();
    const [first, scroller] = await Promise.all([page.getByTestId("bw-best").locator(".bw-ticket").first().boundingBox(), page.locator(".bw-build-scroll").boundingBox()]);
    expect(first!.y + first!.height, "the first best ticket sits whole above the fold").toBeLessThanOrEqual(scroller!.y + scroller!.height);
    await page.getByTestId("bw-build-all").click();
    await expect(page.locator(".bw-build-words")).toBeVisible();
    await page.getByTestId("bw-build").getByRole("button", { name: /close/i }).first().click();

    // run until a card holds the clock; the Next line steps out while it is up
    await page.getByTestId("bw-play").click();
    await expect(page.locator("[data-testid=bw-stop], [data-testid=bw-respond]").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("bw-next-line")).toBeHidden();
  });
}
