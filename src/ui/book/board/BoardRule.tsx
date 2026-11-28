// One board rule on its own page: the plain sentence, whether it is a game rule, each parameter
// with a dial over its range (the same slider as the game in four-year turns, writing to the
// board's own store, ./overrides.ts), how long it waits, how sure it is, and its sources. The rule
// set is shared, so a dial changes every new game of the board, on every board.
import { For, Show, type JSX } from "solid-js";
import { formatNum, pick, t } from "../../../i18n";
import { ConfidenceMark } from "../../parts";
import { BookPage, MarginNote } from "../BookPage";
import { ParamSlider } from "../ParamSlider";
import { sourceTitle, type BModel, type BRule } from "./data";
import { boardRules } from "./overrides";

type Nav = { folio: number; prev: { href: string; label: string } | null; next: { href: string; label: string } | null };

const num = (n: number | undefined) => (n === undefined ? "" : formatNum(n, { maximumFractionDigits: 4 }));
/** A board parameter's name as words: its id with spaces ("strong share"). */
const paramLabel = (name: string): string => name.replace(/_/g, " ");

export function BoardRulePage(props: { m: BModel; rule: BRule } & Nav): JSX.Element {
  const r = () => props.rule;
  const params = () => Object.entries(r().params ?? {});
  const sources = () => r().sources.map((id) => ({ id, s: props.m.sources.find((x) => x.id === id) }));
  return (
    <BookPage
      testid="board-rule-page"
      title={<><span class="data ruleid">{r().id}</span> {pick(r().name)}</>}
      sub={<span class="small">{t("boardend.book.rule.sub", { kind: t(`boardend.book.kind.${r().kind}`), theme: t(`boardend.book.theme.${r().theme}`) })}</span>}
      folio={props.folio} prev={props.prev} next={props.next}
      margin={
        <>
          <MarginNote><p class="small"><ConfidenceMark level={r().confidence as never} /></p></MarginNote>
          <Show when={r().evidence}><MarginNote thread={false}><p class="small">{t(`boardend.book.evidence.${r().evidence}`)}</p></MarginNote></Show>
        </>
      }
    >
      <p class="story">{pick(r().note)}</p>
      <Show when={r().game_rule}><p class="story-small strong">{t("boardend.book.rule.gameRule")}</p></Show>
      <Show when={(r().lag_years ?? 0) > 0}><p class="small">{t("boardend.book.rule.lag", { n: num(r().lag_years) })}</p></Show>
      <Show when={params().length}>
        <h2 class="t-3">{t("boardend.book.rule.params")}</h2>
        <p class="small params-intro" data-testid="board-rule-dials">{t("boardend.book.rule.paramsIntro")}</p>
        <For each={params()}>
          {([name, p]) => (
            <Show
              when={p.min !== undefined && p.max !== undefined}
              fallback={<p class="small">{paramLabel(name)}: <span class="data">{num(p.default)}</span></p>}
            >
              <ParamSlider ruleId={r().id} name={name} label={paramLabel(name)} store={boardRules}
                param={{ default: p.default, min: p.min!, max: p.max!, adjustable: p.adjustable, unit: p.unit }} />
            </Show>
          )}
        </For>
        <p class="small">{t("boardend.book.rule.tune")}</p>
      </Show>
      <h2 class="t-3">{t("boardend.book.rule.sources")}</h2>
      <Show when={sources().length} fallback={<p class="small">{t("boardend.book.rule.noSources")}</p>}>
        <ul class="small">
          <For each={sources()}>
            {(x) => (
              <li>
                <Show when={x.s?.url} fallback={sourceTitle(x.s, x.id)}>
                  <a class="inklink" href={x.s!.url} rel="noopener noreferrer" target="_blank">{sourceTitle(x.s, x.id)}</a>
                </Show>
                <Show when={x.s?.publisher}>{`. ${x.s!.publisher}`}</Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <p><a class="inklink small" href="#/llyfr/bwrdd">{t("boardend.book.back")}</a></p>
    </BookPage>
  );
}
