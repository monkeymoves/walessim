// Luke's note 2: every text colour on the branch sheet ("What you can build") reads at 4.5:1 or
// better on every ground it sits on: the four ticket stocks the branches use (TreeSheet.tsx) and
// paper (the head and the road to the keystone). Colours are read from the token file and the
// board's style sheets (styles/), so a change to either is checked.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast, tokenHex as hex } from "./contrast";

const root = join(__dirname, "..", "..", "..");
const tokens = readFileSync(join(root, "docs", "design", "tokens.css"), "utf8");
const styles = join(__dirname, "styles");
const board = readdirSync(styles).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(styles, f), "utf8")).join("\n");

describe("the branch sheet's colours", () => {
  const grounds = ["ticket-buff", "ticket-green", "ticket-pink", "ticket-blue", "paper"].map((n) => [n, hex(tokens, n)] as const);
  const texts = [["ink", hex(tokens, "ink")], ["ink-2", hex(tokens, "ink-2")], ["warn-on-stock", hex(tokens, "warn-on-stock")]] as const;

  it("uses the deeper warn colour for warn words on a ticket stock", () => {
    for (const cls of ["bw-tree-shutwhy", "bw-ticket-why", "bw-catch"]) expect(board).toMatch(new RegExp(`\\.${cls}\\s*\\{[^}]*color:\\s*var\\(--warn-on-stock\\)`));
  });

  it("reads every text colour at 4.5:1 or better on every ground", () => {
    const low: string[] = [];
    for (const [g, gv] of grounds) for (const [tname, tv] of texts) {
      const c = contrast(tv, gv);
      if (c < 4.5) low.push(`${tname} on ${g}: ${c.toFixed(2)}`);
    }
    expect(low).toEqual([]);
  });
});
