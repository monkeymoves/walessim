/**
 * The boards game.yaml lists, in picker order, for tests that check every board. One home for the
 * list: a test never names the boards by hand, so a new board is checked the day it is added
 * (docs/design/next-boards.md, "Fix two seams first").
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";

export const BOARD_IDS: string[] = (yaml.load(readFileSync(join(__dirname, "..", "..", "model", "board", "game.yaml"), "utf8")) as { boards: string[] }).boards;
