/**
 * The end screen never says two things that cannot both be true (playtest 8, must-fix 4 and 5).
 * Bots play many games on the real model, built from the files on disk as `npm run board:build`
 * does, and every game's ending, evidence, letter and chapters are checked against the board:
 *
 * - no chapter name is told twice, and none is left with an empty slot;
 * - "The second floor" is told only for the term the first tier 2 opened;
 * - "Coming home" only when the valleys gained young adults that term, "The leaving years" only
 *   when they lost them;
 * - a chapter about a keystone names that keystone, opened that term, in its own council;
 * - a chapter about a river flood names a river of the council it names, where a flood landed;
 * - the summary and the evidence never say the gap closed and grew, and agree with the board;
 * - an evidence line or letter that names a project names one working in that council, opened
 *   in that year;
 * - a keystone ending's letter comes from the keystone's own council;
 * - different games with the same ending do not all open on the same letter;
 * - (playtest 9, must-fix 3) the Wales you did not build is never one you built or whose keystone
 *   stands; no gap line says the opposite of a gap chapter; every year given for a keystone (the
 *   letter, the evidence, its moment, its chapter's term) is the year it opened; an ending about an
 *   event (The gamble) names one council in its evidence, its letter and the chapter of that term;
 *   where a letter's council turned a corner, the project it names had opened by then;
 * - (should-fix 2) a town the board never shows is always named with its council, and a chapter's
 *   {town} is in its {council}.
 * - (playtest 10) every year the end gives for a project or a flood is the year the board's season
 *   words give it (should-fix 10: a letter said 2034 where the build said Spring 2035); one flood is
 *   on one river in every telling (must-fix 7); The gamble's summary, evidence and letter agree on
 *   whether work came back (must-fix 8); the record gives every deal its year, never one line
 *   twice (must-fix 1), and ends on the backing the top strip shows in 2050 (must-fix 6); the end
 *   screen offers the letters the engine offers.
 * - (playtest 11, must-fix 12) no line says the gap closed or the furthest behind are better off
 *   beside a place furthest behind that fell; The comeback names that council (behind.ts).
 * The games include careless and losing ones (games.ts). The games are played once
 * per board here; the checks live in chapters.ts and letters.ts.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { behindChecks } from "./behind";
import { chapterChecks } from "./chapters";
import { gamesPerBot, playTruthGames, type Truth } from "./games";
import { letterChecks } from "./letters";
import { BOARD_IDS } from "../boardIds";

/** Every board: the South East and All Wales. Whole games on 22 councils take longer. */
const BOARDS = BOARD_IDS;

describe.each(BOARDS)("on %s", (board) => {
  let truth: Truth;
  beforeAll(() => {
    truth = playTruthGames(board);
  }, 900_000);

  describe("the end screen tells no contradictions (bot games on the real model)", () => {
    it("plays enough games to judge, careless and losing ones among them", () => {
      const { games } = truth;
      expect(games.length).toBeGreaterThanOrEqual(gamesPerBot(board) * 10 + 10);
      expect(games.some((g) => g.state.election.records.some((r) => r.result === "lost")), "a game with an election lost").toBe(true);
      expect(games.some((g) => g.end.scores.band.endsWith("worse")), "a game left worse than 2026").toBe(true);
    });

    letterChecks(() => truth);
    chapterChecks(() => truth);
    behindChecks(() => truth);
  });
});
