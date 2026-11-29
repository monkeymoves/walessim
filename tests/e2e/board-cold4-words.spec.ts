// True words, cold playtest round 4 (playtest 11, must-fix 7 and 13): the home page promises a
// letter from someone who lives there, not "a young person", in both languages; the Rule book
// in the top bar opens on the map game's pages, listed first, and the four-year turns game's
// pages say whose they are.
import { expect, test } from "@playwright/test";

for (const lang of ["en", "cy"] as const) {
  test(`the home page promises a letter from someone who lives there (${lang})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem("etifeddiaeth.v1.lang", l), lang);
    await page.goto("/#/");
    const hook = page.locator(".title-hook");
    await expect(hook).toBeVisible({ timeout: 15_000 });
    await expect(hook).toContainText(lang === "en" ? "someone who lives there" : "rhywun sy'n byw yno");
    await expect(hook).not.toContainText(lang === "en" ? "young person" : "person ifanc");
  });
}

test("the Rule book opens on the map game first, and the four-year game's pages say whose they are", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("etifeddiaeth.v1.lang", "en"));
  await page.goto("/#/heddiw");
  await page.locator(".topnav-tab", { hasText: "Rule book" }).click();
  await expect(page).toHaveURL(/#\/llyfr\/bwrdd$/);
  await expect(page.getByTestId("board-book")).toBeVisible({ timeout: 15_000 });
  // the map game's tab comes first, then the four-year turns game under its own label
  const index = page.locator("nav.bookindex");
  await expect(index.locator(".bookindex-tab").first()).toHaveAttribute("data-testid", "book-board-tab");
  await expect(page.getByTestId("book-four-year")).toHaveText("The four-year turns game");
  await page.goto("/#/llyfr");
  await expect(page.getByTestId("book-contents")).toContainText("four-year turns");
  await page.goto("/#/llyfr/strands");
  await expect(page.getByTestId("strands-page")).toContainText("The four-year turns game");
});
