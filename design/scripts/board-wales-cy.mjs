// Package 18: the picker, the group strip and a group zoom in Cymraeg at 1280 by 800, headless.
//   BASE=http://localhost:4718 OUT=design/shots-build/v3-a2/18/cy [MODELS=/path] node design/scripts/board-wales-cy.mjs
import { mkdirSync } from "fs";
import { openPage } from "./board-wales-shots.mjs";

const base = process.env.BASE ?? "http://localhost:4718";
const out = process.env.OUT ?? "design/shots-build/v3-a2/18/cy";
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openPage();
await page.goto(base + "/#/bwrdd");
await page.getByTestId("bw-go").waitFor({ timeout: 30000 });
await page.locator(".langtoggle button", { hasText: "Cymraeg" }).first().click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/01-picker.png` });
await page.getByTestId("bw-go").click();
await page.getByTestId("bw-clock").waitFor({ timeout: 30000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: `${out}/02-board.png` });
const chip = page.locator(".bw-group-chip").nth(1);
await chip.click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/03-group.png` });
await page.locator(".bw-council-foot button").nth(1).click();
await page.waitForTimeout(600);
await page.locator("[data-testid=bw-law-groups] summary").first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/04-laws.png` });
console.log(JSON.stringify({ errors }));
await browser.close();
