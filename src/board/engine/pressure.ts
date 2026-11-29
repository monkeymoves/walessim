/**
 * The years press on (rule E3, Luke's note 5): doing nothing costs. When a year closes, the
 * future's three tracks wear at every council where it is exposed, and the years wear at Health:
 *
 * - weather wears Homes and Nature, by the council's flood and tip risk steps (their mean);
 * - the economy wears Work and pay, by its big employer risk step;
 * - prices wear Homes and Health, by its real 2026 house price to earnings ratio against the board's mean;
 * - age wears Health every year, by its real 2026 share over 65 against the board's mean.
 *
 * A track presses in proportion to how far it is above E3 `calm`, and below it the years are kind
 * and places mend a little (so a quiet future presses little and a hard one a lot). Nothing presses
 * before E3 `from_year`. A risk step of 3 is fully exposed and a step of 0 still feels E3
 * `exposed_floor` of it: risks a player lowers lower the wear, but never take it all away. A council
 * with E3 `held_projects` projects working in it feels E3 `held_share` less (one project, a share of
 * that): the places left behind wear most. The
 * real exposures are fixed, so good play has to outbuild them. Every size is a game rule (tune). A model
 * without the card has no pressure, as before it. Each change goes through `ctx.change` with the
 * cause `drift`, so Why? names it.
 */
import type { StepCtx } from "./ctx";
import { siteCouncils, trackValue } from "./conditions";
import { optParam } from "./rules";
import { yearOfStep } from "./time";
import type { BoardModel, CouncilCode, MeasureId } from "./types";
import { RULE_IDS } from "./types";

type Real = "affordability" | "age65";

/** A real 2026 figure of a council against the mean of the board's councils (1 at the mean). */
function againstMean(model: BoardModel, code: CouncilCode, key: Real): number {
  const values = model.game.councils.map((c) => model.councils.find((x) => x.code === c)?.real[key]).filter((v): v is number => typeof v === "number");
  const mean = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const v = model.councils.find((x) => x.code === code)?.real[key];
  return typeof v === "number" && mean > 0 ? v / mean : 1;
}

/** What wears one council in a year: each measure and its loss (negative when the years are kind), before any `years` scaling. */
export function pressureOn(model: BoardModel, ctx: Pick<StepCtx, "state" | "step">, code: CouncilCode): Partial<Record<MeasureId, number>> {
  const p = (name: string) => optParam(model, RULE_IDS.pressure, name) ?? 0;
  const c = ctx.state.councils[code];
  if (!c) return {};
  const calm = p("calm");
  const floor = p("exposed_floor");
  const above = (track: "weather" | "economy" | "prices") => (trackValue(model, ctx.state, track, ctx.step) - calm) / Math.max(1e-9, 1 - calm);
  const exposed = (step: number) => floor + (1 - floor) * Math.min(3, Math.max(0, step)) / 3;
  // A place with projects working in it is looked after: E3 `held_projects` of them take E3 `held_share` off the wear, fewer take less.
  const working = ctx.state.projects.filter((x) => x.status === "working" && siteCouncils(model, x).includes(code)).length;
  const held = 1 - p("held_share") * Math.min(1, working / Math.max(1, p("held_projects")));
  const weather = held * p("weather_per_year") * above("weather") * exposed((c.risks.flood + c.risks.tip) / 2);
  const economy = held * p("economy_per_year") * above("economy") * exposed(c.risks.employer);
  const prices = held * p("prices_per_year") * above("prices") * againstMean(model, code, "affordability");
  const age = held * p("age_per_year") * againstMean(model, code, "age65");
  return { homes: weather + prices, nature: weather, work: economy, health: prices + age };
}

/** Rule E3 when `years` close (1 at a quarter year step): every council loses what wears it (or mends, in kind years). */
export function pressOn(ctx: StepCtx, years: number): void {
  const { model } = ctx;
  const from = optParam(model, RULE_IDS.pressure, "from_year");
  if (from === undefined || yearOfStep(model, ctx.step) < from) return;
  for (const code of model.game.councils) {
    for (const [m, loss] of Object.entries(pressureOn(model, ctx, code)) as [MeasureId, number][]) {
      if (loss !== 0) ctx.change({ council: code, quantity: m, delta: -loss * years, rule: RULE_IDS.pressure, cause: { kind: "drift" } });
    }
  }
}
