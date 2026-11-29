/**
 * The bot gate (docs/design/v2-board.md sections 13.2 and 16.6, the four marks playtest 9 added:
 * careless loses, skill still wins, coins have a use, laws cost, and the two playtest 10 added: a
 * lever exists, no wipe-out; v3-wales.md section 4 for a board with map groups; the range of
 * results of Luke's note 5, bots-marks-range.ts, with each bot's median by hard and kind future): plays the
 * thirteen strategy bots over many game numbers, across every start and future, plus the
 * measures that need games of their own, and prints one board's table. Writes it as that board's
 * section of docs/design/board-balance-log.md (other boards' sections are kept) unless --no-write.
 * Games run in parallel worker threads (one per core less one); each job is seeded and its result
 * kept in its own slot, so the table is the same whatever the number of workers.
 *
 *   npx tsx scripts/board-balance.ts                   200 game numbers on the default board (public/board-model.json)
 *   npx tsx scripts/board-balance.ts --board wales     the same on public/board-model.wales.json
 *   npx tsx scripts/board-balance.ts --quick           20 game numbers (50 on a board with map groups), 200 random search runs
 *   npx tsx scripts/board-balance.ts --fixture         the three council fixture
 *   options: --games N  --search N  --workers N (1 runs in this process)  --no-write  --out <path>  --model <compiled model file>
 *
 * The bots and every measure play the rules' defaults, never the rule book's dials. Exit code 0
 * whether marks pass or fail: the table is the result. Balance is tuned in model/board/ only.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { hashSeed } from "../src/engine/rng";
import { acceptBoardModel } from "../src/board/model/load";
import { boardFixture } from "../src/board/engine/fixture";
import { allBots, playGame, random, realEngine, skilled, startFor } from "../src/board/engine/bots";
import { groupFirst, groupRescue, mostPeopleGroup, spreader } from "../src/board/engine/bots-variants";
import { botSummary, coinWatch, earlyWatch, median, pauseWatch, runResult, type RunResult } from "../src/board/engine/bots-balance";
import { balanceTable, tableMarkdown } from "../src/board/engine/bots-marks";
import { groupRows } from "../src/board/engine/bots-marks-groups";
import { rangeMarkdown } from "../src/board/engine/bots-marks-range";
import { boardModelUrl } from "../src/board/model/load";
import { clockExact, compoundRatio, idleDrift, lawCost, lawPay } from "../src/board/engine/bots-probes";
import { leverWatch } from "../src/board/engine/bots-levers";
import { keystonesStanding } from "../src/board/engine/end-conditions";
import { drawFuture, scheduledSeverity } from "../src/board/engine/events";
import { param } from "../src/board/engine/rules";
import type { BoardModel } from "../src/board/engine/types";
import { RULE_IDS } from "../src/board/engine/types";

/** The command line; a worker thread is handed its parent's. */
const args: string[] = isMainThread ? process.argv.slice(2) : (workerData as { args: string[] }).args;
const flag = (name: string) => args.includes(`--${name}`);
const num = (name: string, dflt: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : dflt;
};
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const quick = flag("quick");
const SEARCH = num("search", quick ? 200 : 5000);
const SEARCH_CHUNK = 50;
const ROOT = resolve(import.meta.dirname, "..");
const OUT = opt("out") ? resolve(opt("out")!) : resolve(ROOT, "docs/design/board-balance-log.md");

/** The model to play: --fixture, --model <file>, --board <id> (public/board-model.<id>.json), else the default board. */
function loadModel(): { model: BoardModel; label: string } {
  if (flag("fixture")) return { model: boardFixture(), label: "the three council fixture" };
  const file = opt("model") ? resolve(opt("model")!) : resolve(ROOT, "public", opt("board") ? boardModelUrl(opt("board")!) : "board-model.json");
  if (!existsSync(file)) {
    if (opt("board") || opt("model")) throw new Error(`No compiled model at ${file}: run npm run board:build first`);
    return { model: boardFixture(), label: "the three council fixture" };
  }
  return { model: acceptBoardModel(JSON.parse(readFileSync(file, "utf8"))), label: file.startsWith(ROOT) ? file.slice(ROOT.length + 1) : file };
}

const MODEL = loadModel();
/** A board with map groups (All Wales) plays the group bots too, and its quick run is 50 game numbers (v3-wales.md section 4). */
const GROUPED = MODEL.model.game.map_groups.length > 0;
const GAMES = num("games", quick ? (GROUPED ? 50 : 20) : 200);
/** Games for the measures with their own games (idle drift, early choices compound), and for Skilled at random sites. */
const PROBE_GAMES = Math.min(GAMES, quick ? 6 : 20);
const SHUFFLE_GAMES = Math.min(GAMES, quick ? 20 : 60);
/** Games for Laws pay: each plays Skilled once per law and once without (Luke's note 10). */
const LAWPAY_GAMES = Math.min(GAMES, quick ? 12 : 40);

type Job =
  | { kind: "bots"; game: number }
  | { kind: "shuffled"; game: number }
  | { kind: "spreader"; game: number }
  | { kind: "levers"; game: number }
  | { kind: "groups"; game: number }
  | { kind: "search"; from: number; to: number }
  | { kind: "probe"; game: number }
  | { kind: "lawpay"; game: number };
type Out =
  | { kind: "bots"; runs: RunResult[] }
  | { kind: "shuffled"; result: number }
  | { kind: "spreader"; result: number }
  | { kind: "levers"; cases: number; lifted: number }
  | { kind: "groups"; runs: RunResult[] }
  | { kind: "search"; runs: number; four: number; three: number }
  | { kind: "probe"; drift: number; ratio: number | null; law: { most: number; least: number } }
  | { kind: "lawpay"; pay: Record<string, number> };

/** One job, in whichever process runs it. */
function runJob(model: BoardModel, job: Job): Out {
  if (job.kind === "bots") {
    const start = startFor(model, job.game);
    return { kind: "bots", runs: allBots(model).map((bot) => {
      const watch = earlyWatch(model);
      const coins = coinWatch();
      const pauses = pauseWatch(model);
      const state = playGame(model, bot, job.game, start, realEngine, watch.observe, (r) => { coins.observe(r); pauses.observe(r); });
      return runResult(model, bot.id, job.game, state, watch.early(), coins.coins(), pauses.pauses());
    }) };
  }
  if (job.kind === "shuffled") {
    const start = startFor(model, job.game);
    return { kind: "shuffled", result: runResult(model, "skilled-shuffled", job.game, playGame(model, skilled({ shuffleSites: true }), job.game, start)).result };
  }
  if (job.kind === "spreader") {
    return { kind: "spreader", result: runResult(model, "spreader", job.game, playGame(model, spreader(), job.game, startFor(model, job.game))).result };
  }
  if (job.kind === "levers") {
    const watch = leverWatch(model);
    playGame(model, skilled(), job.game, startFor(model, job.game), realEngine, watch.observe);
    return { kind: "levers", ...watch.count() };
  }
  if (job.kind === "groups") {
    const start = startFor(model, job.game);
    const bots = [groupFirst(model), ...model.game.map_groups.map((g) => groupRescue(g.id))].filter((b) => b !== null);
    return { kind: "groups", runs: bots.map((bot) => runResult(model, bot.id, job.game, playGame(model, bot, job.game, start))) };
  }
  if (job.kind === "search") {
    const out = { kind: "search" as const, runs: 0, four: 0, three: 0 };
    for (let g = job.from; g < job.to; g++) {
      const k = keystonesStanding(model, playGame(model, random, 100000 + g, startFor(model, g))).length;
      out.runs++;
      if (k >= 4) out.four++;
      if (k === 3) out.three++;
    }
    return out;
  }
  if (job.kind === "lawpay") return { kind: "lawpay", pay: lawPay(model, job.game) };
  return { kind: "probe", drift: idleDrift(model, job.game), ratio: compoundRatio(model, job.game), law: lawCost(model, job.game) };
}

function jobs(): Job[] {
  const out: Job[] = [];
  for (let g = 1; g <= PROBE_GAMES; g++) out.push({ kind: "probe", game: g });
  for (let g = 1; g <= GAMES; g++) out.push({ kind: "bots", game: g });
  for (let g = 1; g <= LAWPAY_GAMES; g++) out.push({ kind: "lawpay", game: g });
  for (let g = 1; g <= SHUFFLE_GAMES; g++) out.push({ kind: "shuffled", game: g });
  for (let g = 1; g <= SHUFFLE_GAMES; g++) out.push({ kind: "spreader", game: g });
  for (let g = 1; g <= SHUFFLE_GAMES; g++) out.push({ kind: "levers", game: g });
  if (GROUPED) for (let g = 1; g <= SHUFFLE_GAMES; g++) out.push({ kind: "groups", game: g });
  for (let g = 1; g <= SEARCH; g += SEARCH_CHUNK) out.push({ kind: "search", from: g, to: Math.min(SEARCH + 1, g + SEARCH_CHUNK) });
  return out;
}

/**
 * About how long a job takes, in seconds of one worker (an All Wales quick run, 29 Nov 2026): only
 * the order jobs are handed out in, biggest first, so no worker is left with a long one at the end.
 */
function size(job: Job): number {
  if (job.kind === "search") return (job.to - job.from) * 1.1;
  if (job.kind === "bots") return 25;
  if (job.kind === "groups") return 19;
  if (job.kind === "levers" || job.kind === "probe") return 7;
  if (job.kind === "lawpay") return 4 * (MODEL.model.laws.length + 1);
  return 3;
}

/** Run the jobs across worker threads (this same script), each result in its job's own slot. */
async function runAll(model: BoardModel, all: Job[]): Promise<Out[]> {
  const workers = Math.max(1, Math.min(num("workers", availableParallelism() - 1), all.length));
  if (workers === 1) return all.map((j) => runJob(model, j));
  const results: Out[] = new Array(all.length);
  // a stable sort, so the hand out order is the same every run
  const order = all.map((j, i) => ({ i, size: size(j) })).sort((a, b) => b.size - a.size).map((x) => x.i);
  let next = 0;
  await Promise.all(Array.from({ length: workers }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { args } });
    let current = -1;
    const send = () => {
      if (next >= order.length) {
        void worker.terminate();
        done();
        return;
      }
      current = order[next++]!;
      worker.postMessage(all[current]);
    };
    worker.on("message", (m: Out) => {
      results[current] = m;
      send();
    });
    worker.on("error", fail);
    worker.on("exit", (code) => {
      if (current >= 0 && results[current] === undefined) fail(new Error(`A balance worker stopped (code ${code}) on job ${current}`));
    });
    send();
  })));
  return results;
}

function worker(): void {
  parentPort!.on("message", (job: Job) => parentPort!.postMessage(runJob(MODEL.model, job)));
}

/** Each law's mean result change over the Laws pay games, or undefined with none run. */
function lawPayMeans(pays: Record<string, number>[]): Record<string, number> | undefined {
  if (!pays.length) return undefined;
  const ids = Object.keys(pays[0]!);
  return Object.fromEntries(ids.map((id) => [id, pays.reduce((a, p) => a + (p[id] ?? 0), 0) / pays.length]));
}

/** The log with this board's section put in place of its old one (or added); other boards' sections are kept. */
function withSection(old: string, id: string, section: string): string {
  const head = [
    "# Board balance log",
    "",
    "One section per board, each written by `npx tsx scripts/board-balance.ts --board <id>`; a run rewrites only its own board's section.",
    "Every size in the game is a game rule; these are measures of the bots, not of Wales.",
    "",
  ].join("\n");
  const parts = old.split(/^(?=## .+ \(`[a-z0-9-]+`\)$)/m).filter((p) => p.startsWith("## "));
  const mine = `(\`${id}\`)`;
  const i = parts.findIndex((p) => p.split("\n")[0]!.endsWith(mine));
  if (i >= 0) parts[i] = section;
  else parts.push(section);
  return head + "\n" + parts.map((p) => p.trimEnd() + "\n").join("\n");
}

async function main(): Promise<void> {
  const { model, label } = MODEL;
  const t0 = Date.now();
  const outs = await runAll(model, jobs());
  const runs = outs.flatMap((o) => (o.kind === "bots" ? o.runs : []));
  const shuffled = outs.flatMap((o) => (o.kind === "shuffled" ? [o.result] : []));
  const spread = outs.flatMap((o) => (o.kind === "spreader" ? [o.result] : []));
  const search = { runs: 0, four: 0, three: 0 };
  for (const o of outs) if (o.kind === "search") { search.runs += o.runs; search.four += o.four; search.three += o.three; }
  const probes = outs.flatMap((o) => (o.kind === "probe" ? [o] : []));
  const levers = { cases: 0, lifted: 0 };
  for (const o of outs) if (o.kind === "levers") { levers.cases += o.cases; levers.lifted += o.lifted; }
  const groupRuns = outs.flatMap((o) => (o.kind === "groups" ? o.runs : []));
  const ratios = probes.flatMap((p) => (p.ratio === null ? [] : [p.ratio]));
  const sev = Array.from({ length: GAMES }, (_, i) => scheduledSeverity(model, hashSeed(i + 1), drawFuture(model, hashSeed(i + 1))));
  const clock = clockExact(model, 1);
  const seconds = (Date.now() - t0) / 1000;
  const rows = balanceTable(runs, {
    idleDrift: Math.max(...probes.map((p) => Math.abs(p.drift))),
    shuffledMedian: median(shuffled),
    spreaderMedian: median(spread),
    compoundRatio: ratios.length ? median(ratios) : NaN,
    lawCost: probes.length ? { most: median(probes.map((p) => p.law.most)), least: median(probes.map((p) => p.law.least)) } : undefined,
    lawPay: lawPayMeans(outs.flatMap((o) => (o.kind === "lawpay" ? [o.pay] : []))),
    searchKeystones: search,
    severity: { min: Math.min(...sev), max: Math.max(...sev), lo: param(model, RULE_IDS.severity, "min"), hi: param(model, RULE_IDS.severity, "max") },
    endingsTotal: model.endings.length,
    chaptersTotal: model.chapters.length,
    clock,
    levers,
    // a board in groups doubled its engine work when builds began to share across a part of Wales (rule S5, ADR 0019)
    seconds: { taken: seconds, quick, ...(GROUPED ? { limit: quick ? 600 : 3600 } : {}) },
    councils: model.game.councils.length,
    ...(GROUPED ? { boardRows: groupRows(runs, groupRuns, { groups: model.game.map_groups, firstGroup: mostPeopleGroup(model)! }) } : {}),
  });
  const botRows = (rs: RunResult[]) => botSummary(rs).map((b) => `| ${b.bot} | ${b.median.toFixed(1)} | ${b.p10.toFixed(1)} to ${b.p90.toFixed(1)} | ${b.keystones.toFixed(2)} | ${Object.entries(b.endings).sort((a, c) => c[1] - a[1]).map(([e, n]) => `${e} ${n}`).join(", ")} |`);
  const passed = rows.filter((r) => r.pass).length;
  const section = [
    `## ${model.game.region.en} (\`${model.game.board}\`)`,
    ``,
    `Model: ${label} (hash ${model.meta.hash}${model.meta.fixture ? ", fixture: illustrative numbers" : ""}), ${model.game.councils.length} councils. ${GAMES} game numbers, every start in turn, futures drawn from the game number. ${SEARCH} random search runs, ${PROBE_GAMES} games for the idle, compounding and law measures, ${SHUFFLE_GAMES} each for Skilled at random sites, for Spreader and for the lever measure${GROUPED ? ", and for each group bot" : ""}. Took ${seconds.toFixed(0)} seconds.`,
    ``,
    `### Pass marks: ${passed} of ${rows.length} met`,
    ``,
    tableMarkdown(rows),
    ``,
    `### Range of results (Luke's note 5)`,
    ``,
    `Each bot's median result less 2026, in points out of 100: in all its runs, in the hard future and in the kind one.`,
    ``,
    rangeMarkdown(runs),
    ``,
    `### Bots`,
    ``,
    `| Bot | Median result | 10th to 90th | Keystones (mean) | Endings |`,
    `|---|---|---|---|---|`,
    ...botRows(runs),
    ...botRows(groupRuns),
    ``,
  ].join("\n");
  console.log(section);
  if (!flag("no-write")) writeFileSync(OUT, withSection(existsSync(OUT) ? readFileSync(OUT, "utf8") : "", model.game.board, section));
}

if (isMainThread) void main();
else worker();
