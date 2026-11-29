// Luke's note 2: every text colour on the branch sheet ("What you can build") reads at 4.5:1 or
// better on every ground it sits on: the four ticket stocks the branches use (TreeSheet.tsx) and
// paper (the head and the road to the keystone). Colours are read from the token file and
// board.css, so a change to either is checked.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..", "..");
const tokens = readFileSync(join(root, "docs", "design", "tokens.css"), "utf8");
const board = readFileSync(join(__dirname, "board.css"), "utf8");

/** The first hex value a custom property is given in a style sheet. */
function hex(css: string, name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`no hex value for --${name}`);
  return m[1]!;
}

function luminance(h: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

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
