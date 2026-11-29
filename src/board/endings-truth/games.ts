/**
 * The games endings-truth.test.ts judges, and the helpers that read what their end screens say.
 * Bots play many games on the real model, built from the files on disk as `npm run board:build`
 * does. The games include careless and losing ones: idle games that build nothing, careless
 * gamblers who land one big employer and nothing else, and extra Random and Scatter games.
 * Test support only: nothing in the game imports it.
 */
import { assembleBoardModel } from "../../../scripts/board/assemble";
import { readBoardInputs } from "../../../scripts/board/read-inputs";
import { act, advance, newBoard } from "../engine/clock";
import { allBots, playGame, startFor } from "../engine/bots";
import { inArea } from "../engine/areas";
import { ending } from "../engine/endings";
import { metReady } from "../engine/events-protect";
import { frameAtYear } from "../engine/frame";
import { shownYear } from "../engine/story-terms";
import type { BoardModel, BoardState, ChapterRecord, Ending, EventRecord, SayVar, Text } from "../engine/types";

/** One finished game and its ending. */
export interface TruthGame { label: string; state: BoardState; end: Ending }

/** The model of one board and the games played on it. */
export interface Truth { model: BoardModel; games: TruthGame[] }

/** Games per bot: a game on 22 councils takes about three times as long, so All Wales plays one round. */
export const gamesPerBot = (board: string): number => (board === "wales" ? 1 : 2);

const CARELESS = ["random", "scatter"];

/**
 * A player who builds nothing and answers every event the cheapest way: the hardest game, which
 * loses most elections (playtest 8: "a losing game"). Its story must still tell no contradiction.
 * With `gamble`, a careless gambler: lands one big employer as soon as the purse allows, and nothing else.
 */
function idleGame(m: BoardModel, n: number, gamble?: string): BoardState {
  let s = newBoard(m, n, m.starts[n % m.starts.length]!.id);
  for (let guard = 0; guard < 2000 && s.phase !== "ended"; guard++) {
    if (gamble && s.phase !== "respond" && !s.projects.some((p) => p.project === "big-employer")) {
      try { s = act(m, s, { kind: "build", project: "big-employer", site: { council: gamble } }); } catch { /* not yet affordable */ }
    }
    if (s.phase === "respond") {
      for (const p of s.pending) {
        if (p.kind !== "respond") continue;
        const def = m.events.find((d) => d.id === p.event)!;
        s = act(m, s, { kind: "respond", event: p.event, response: (def.responses.find((r) => r.cost === 0) ?? def.responses[0]!).id });
      }
      continue;
    }
    s = advance(m, s, { maxSteps: 4 }).state;
  }
  return s;
}

/** Plays every game on one board: each bot with its own game number and start, then extra careless, idle and gambler games. */
export function playTruthGames(board: string): Truth {
  const model = assembleBoardModel({ ...readBoardInputs(), board }).model;
  const games: TruthGame[] = [];
  const bots = allBots(model);
  const play = (bot: (typeof bots)[number], n: number, start: string) => {
    const state = playGame(model, bot, n, start);
    games.push({ label: `${bot.id} game ${n}`, state, end: ending(model, state) });
  };
  for (let round = 0; round < gamesPerBot(board); round++) {
    bots.forEach((bot, i) => play(bot, 4100 + round * 97 + i * 13, startFor(model, i + round)));
  }
  for (const bot of bots.filter((b) => CARELESS.includes(b.id))) {
    for (const n of [5203, 5311, 5419]) play(bot, n, startFor(model, n));
  }
  for (const n of [31, 34, 37]) {
    const state = idleGame(model, n);
    games.push({ label: `idle game ${n}`, state, end: ending(model, state) });
  }
  // careless gamblers in the valleys, so The gamble is judged whatever the bots do
  const valleys = inArea(model, "edge");
  for (const n of [41, 43, 47, 53]) {
    const state = idleGame(model, n, valleys[n % valleys.length]);
    games.push({ label: `gambler game ${n}`, state, end: ending(model, state) });
  }
  return { model, games };
}

/** A slot's English. */
export const en = (v: SayVar | undefined): string => (v === undefined ? "" : typeof v === "object" ? (v as Text).en : String(v));

/** A text's English with its slots filled; an unknown slot is left as `{name}`. */
export const fill = (text: Text, vars: Record<string, SayVar>): string => text.en.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? en(vars[k]) : all));

export const councilByName = (model: BoardModel, name: string) => model.councils.find((c) => c.name.en === name)?.code;
export const chapterDef = (model: BoardModel, rec: ChapterRecord) => model.chapters.find((c) => c.id === rec.chapter)!;
export const projectNamed = (model: BoardModel, name: string) => model.projects.find((d) => d.name.en === name);

/** The mean young adult share over some councils of a board. */
export const youngMean = (board: Record<string, { young: number }> | undefined, codes: string[]) => codes.reduce((a, c) => a + (board?.[c]?.young ?? 0), 0) / codes.length;

/** The end of a term as a board: the yearly frame of its closing year (2050 is the state itself). */
export const boardAt = (model: BoardModel, s: BoardState, year: number) => (year >= model.game.end_year ? s.councils : frameAtYear(s, year)?.councils);

/** The year a project opened, as its build card says it ("Working from Spring 2035"). */
export const openYear = (model: BoardModel, p: { readyStep: number }) => shownYear(model, p.readyStep + 1);

/** Floods a chapter may tell: those that landed, and warnings something built called off (a "held" chapter, Luke's note 3). */
export const toldEvents = (s: BoardState): EventRecord[] => [...s.events, ...metReady(s).map((m) => ({ event: m.event, step: m.step, councils: m.councils, severity: 0, prepared: true }))];

/** Every sentence the end screen fills from a game, in English, with where it came from. */
export function saidOf(model: BoardModel, g: TruthGame): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const c of g.end.story.chapters) {
    const def = chapterDef(model, c);
    out.push({ where: `chapter ${c.chapter}`, text: `${fill(def.name, c.slots)}. ${fill(def.line, c.slots)}` });
  }
  for (const l of g.end.evidence) out.push({ where: "evidence", text: fill(l.say.vars!.line as Text, l.say.vars!) });
  const letter = model.letters.find((l) => l.id === g.end.letter.letter);
  const slots = g.end.letter.slots as Record<string, SayVar>;
  if (letter) for (const part of [letter.salutation, letter.body, letter.named, letter.signoff]) out.push({ where: `letter ${letter.id}`, text: fill(part, slots) });
  return out;
}
