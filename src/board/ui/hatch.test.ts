// Luke's note 2: diagonal hatching behind words is hard to read. On every board screen a hatch sits
// only on a narrow edge strip (a ::before or ::after no wider than 18px, or a background sized to a
// strip and not repeated) or on a mark that holds no words. A new hatch behind text fails here.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const dir = __dirname;
/** The board's own sheets, and the shared parts the board's buttons wear (a disabled button among them). */
const sharedParts = join(dir, "..", "..", "ui", "parts", "parts.css");
const cssFiles = [...(readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith(".css")).map((f) => join(dir, f)), sharedParts];

/** A diagonal hatch: the hatch tokens, or a repeating gradient at 45 or 135 degrees. */
const HATCH = /var\(--(pencil|warn-hatch|lens-nodata)\)|repeating-linear-gradient\(\s*(45|135)deg/;

/** Marks that hold no words, each checked by hand. The selector, and what is there instead of text. */
const NO_WORDS: Record<string, string> = {
  ".bw-bar-ghost.down": "an empty span on a measure bar (Bar.tsx)",
  ".bw-tl-warning": "a warned event's block on the time line: an icon on its own plain ground; its council's name sits outside the block on paper",
};

interface Rule { file: string; selector: string; body: string }

/** Every innermost rule, so rules inside @media are read with their own selectors. */
function rules(): Rule[] {
  const out: Rule[] = [];
  for (const f of cssFiles) {
    const css = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push({ file: relative(dir, f), selector: m[1]!.trim(), body: m[2]! });
  }
  return out;
}

/** A hatch that is only an edge strip or on a mark with no words. */
function allowed(r: Rule): boolean {
  const parts = r.selector.split(",").map((s) => s.trim());
  const width = r.body.match(/(?:^|;)\s*width:\s*(\d+(?:\.\d+)?)px/);
  const pseudoStrip = parts.every((s) => /::?(before|after)$/.test(s)) && !!width && Number(width[1]) <= 18;
  const sizedStrip = /no-repeat/.test(r.body) && /\/\s*\d+px\s+100%/.test(r.body);
  const mark = parts.every((s) => / i$/.test(s) || s in NO_WORDS);
  return pseudoStrip || sizedStrip || mark;
}

describe("hatching on the board screens", () => {
  it("reads the board's style sheets and the shared parts, the tree's and the disabled button among them", () => {
    expect(cssFiles.map((f) => relative(dir, f))).toContain(join("styles", "sheets.css"));
    expect(rules().some((r) => r.selector === ".btn:disabled")).toBe(true);
    expect(rules().some((r) => r.selector.startsWith(".bw-tree-tier"))).toBe(true);
  });

  it("never puts a hatch behind words", () => {
    const behind = rules().filter((r) => HATCH.test(r.body) && !allowed(r)).map((r) => `${r.file}: ${r.selector}`);
    expect(behind).toEqual([]);
  });

  it("keeps the shut steps on the branch sheet marked by an edge strip", () => {
    const strip = rules().find((r) => r.selector === ".bw-tree-tier.shut::before");
    expect(strip && HATCH.test(strip.body) && allowed(strip)).toBe(true);
  });
});
