// Luke's note 8: each measure's words and figures wear its colour, and every text shade reads at
// 4.5:1 or better on every ground it can sit on. The colours are read from the token file, so a
// token changed below the line fails here, as does a map ramp that wears another goal's colour.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { setLang } from "../../i18n";
import { MEASURE_IDS } from "../engine/api";
import { acceptBoardModel } from "../model";
import { t } from "./lang";
import { contrast, tokenHex } from "./contrast";
import { changeMarks, isMeasure, MEASURE_GOAL, tintParts } from "./measureColours";
import { measureName, signed } from "./words";

const tokens = readFileSync(join(__dirname, "..", "..", "..", "docs", "design", "tokens.css"), "utf8");

/** Every light ground a measure's words can sit on: sheets, tracing paper, warn paper, the board, the four ticket stocks. */
const LIGHT = ["paper", "paper-2", "paper-yfory", "warn-paper", "board", "ticket-buff", "ticket-green", "ticket-pink", "ticket-blue"];

describe("measure colours", () => {
  it("reads every text shade at 4.5:1 or better on every light ground and on slate", () => {
    const low: string[] = [];
    for (const m of MEASURE_IDS) {
      const ink = tokenHex(tokens, `measure-${m}-ink`);
      for (const g of LIGHT) {
        const c = contrast(ink, tokenHex(tokens, g));
        if (c < 4.5) low.push(`${m} ink on ${g}: ${c.toFixed(2)}`);
      }
      const onSlate = contrast(tokenHex(tokens, `measure-${m}-on-slate`), tokenHex(tokens, "slate"));
      if (onSlate < 4.5) low.push(`${m} on slate: ${onSlate.toFixed(2)}`);
    }
    expect(low).toEqual([]);
  });

  it("gives every measure its goal's yarn and twist, the same goal the map's ramp uses", () => {
    for (const m of MEASURE_IDS) {
      const goal = MEASURE_GOAL[m];
      expect(tokens).toMatch(new RegExp(`--measure-${m}:\\s*var\\(--yarn-${goal}\\);`));
      expect(tokens).toMatch(new RegExp(`--measure-${m}-twist:\\s*var\\(--twist-${goal}\\);`));
      expect(tokens).toMatch(new RegExp(`\\[data-measure="${m}"\\]\\s*\\{[^}]*--m-ink:\\s*var\\(--measure-${m}-ink\\)[^}]*--m-on-slate:\\s*var\\(--measure-${m}-on-slate\\)`));
    }
    expect(new Set(Object.values(MEASURE_GOAL)).size).toBe(MEASURE_IDS.length);
  });

  it("knows the six measures from other quantities", () => {
    for (const m of MEASURE_IDS) expect(isMeasure(m)).toBe(true);
    for (const q of ["backing", "young_adults", "fairness", "", null, undefined]) expect(isMeasure(q)).toBe(false);
  });
});

describe("tintParts", () => {
  const marks = [{ word: "Work and pay", measure: "work" }, { word: "+0.3", measure: "work" }, { word: "Work", measure: "work" }, { word: "Young adults", measure: "young_adults" }];

  it("keeps every character, in order, whatever the sentence", () => {
    for (const text of ["", "Cardiff: Work and pay +0.3.", "Work and pay, Work and pay +0.3 and +0.3", "Young adults left. Nothing else.", "+0.3"]) {
      expect(tintParts(text, marks).map((p) => p.text).join("")).toBe(text);
    }
  });

  it("colours a measure's name and change, the longest name whole, and leaves other quantities as ink", () => {
    expect(tintParts("Cardiff: Work and pay +0.3. Young adults -1.", marks)).toEqual([
      { text: "Cardiff: " }, { text: "Work and pay", measure: "work" }, { text: " " }, { text: "+0.3", measure: "work" }, { text: ". Young adults -1." },
    ]);
  });
});

const realPath = join(__dirname, "..", "..", "..", "public", "board-model.southeast.json");

describe.skipIf(!existsSync(realPath))("measure words in real sentences", () => {
  const model = acceptBoardModel(JSON.parse(readFileSync(realPath, "utf8")));
  /** Sentences that name a measure, each after a word that may mutate it in Cymraeg. */
  const keys = ["boardui.deal.pick", "boardui.deal.must", "boardui.preview.line", "boardui.why.title", "boardui.holds.fell", "boardui.council.real", "boardui.build.offDeal"];

  for (const lang of ["en", "cy"] as const) {
    it(`colours every measure's name and change in ${lang === "en" ? "English" : "Cymraeg"}`, () => {
      setLang(lang);
      try {
        const missed: string[] = [];
        for (const m of MEASURE_IDS) for (const key of keys) {
          const text = t(key, { council: "Cardiff", measure: measureName(model, m), d: signed(0.3), year: 2030, when: "2030", moved: "1" });
          const tinted = tintParts(text, changeMarks(model, m, 0.3)).filter((p) => p.measure === m).map((p) => p.text).join(" ");
          if (!tinted || (text.includes(signed(0.3)) && !tinted.includes(signed(0.3)))) missed.push(`${lang} ${key} ${m}: ${text}`);
        }
        expect(missed).toEqual([]);
      } finally {
        setLang("en");
      }
    });
  }
});
