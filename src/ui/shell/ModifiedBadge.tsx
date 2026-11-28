// "You changed the rules of ...": shown app-wide whenever a rule book dial has been changed, one
// badge per game, each naming its game and counting only that game's changes, with a link to the
// changes and a tab to put that game's rules back. A hatched warning tab and plain words.
import { For, Show, type JSX } from "solid-js";
import { t, tn } from "../../i18n";
import { v1Rules, type OverrideStore } from "../book/overrides";
import { boardRules } from "../book/board/overrides";

/** The two games whose rules can change: the four-year turns (v1) and the board. */
const GAMES: { store: OverrideStore; words: string; href: string; testid: string }[] = [
  { store: v1Rules, words: "shell.modified", href: "#/llyfr/changed", testid: "modified-badge" },
  { store: boardRules, words: "shell.modifiedBoard", href: "#/llyfr/bwrdd/changed", testid: "modified-badge-board" },
];

export function ModifiedBadge(props: { class?: string }): JSX.Element {
  return (
    <For each={GAMES}>
      {(g) => (
        <Show when={g.store.isModified()}>
          <div class={`modified warnstrip${props.class ? " " + props.class : ""}`} role="status" data-testid={g.testid}>
            <span class="modified-words">
              <a href={g.href} class="modified-link">{t(g.words)}</a>
              <span class="small modified-count">{tn("shell.modifiedCount", Object.keys(g.store.overrides()).length)}</span>
            </span>
            <button type="button" class="btn btn-tab modified-reset" onClick={() => g.store.resetOverrides()}>
              {t("shell.modifiedReset")}
            </button>
          </div>
        </Show>
      )}
    </For>
  );
}
