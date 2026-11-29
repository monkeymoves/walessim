/**
 * Where a needs-you target is on screen, and where the focus goes when the player asks for it
 * (v3-wales.md section 2). Each screen marks its own target with a data attribute, so the outline
 * finds it by what it is, not by its look:
 *
 * - `data-needs="answers"` the event card's answers (Respond.tsx), `"deals"` the deals to pick
 *   (DealChoice.tsx), `"law"` a won election's law change (Election.tsx), `"visit-offer"` Go and visit with Carry on on a visit card (StopCard.tsx),
 *   `"visit"` a place visit's choices or its Done (place/), `"carry-on"` a card's
 *   Carry on (StopCard.tsx, TermReport.tsx), `"play"` and `"next"` the clock (Clock.tsx);
 * - `data-needs-close="<reading>"` on a sheet, Why?, a warning or a past term report: its first
 *   Close button is the target;
 * - `data-needs-card` on a card: asked for a card's target, the focus lands on the card's heading
 *   (its `aria-labelledby`), never on a button that answers (cold playtest 10, must fix 10).
 */
import type { NeedsTarget } from "./waiting";

/** Each group of answers by what it answers. */
const ANSWERS = { event: "answers", deal: "deals", law: "law", visit: "visit-offer" } as const;

/** The CSS selector of a target's element. */
export function needsSelector(t: NeedsTarget): string {
  switch (t.kind) {
    case "answers": return `[data-needs="${ANSWERS[t.of]}"]`;
    case "visit": return `[data-needs="visit"]`;
    case "carryOn": return `[data-needs="carry-on"]`;
    case "close": return `[data-needs-close="${t.what}"] .btn-close`;
    case "play": return `[data-needs="play"]`;
    case "next": return `[data-needs="next"]`;
  }
}

const drawn = (el: Element): boolean => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Every element on screen that is this target. The board draws exactly one (tests/e2e/board-needs.spec.ts). */
export const targetsOnScreen = (t: NeedsTarget, root: ParentNode = document): Element[] =>
  Array.from(root.querySelectorAll(needsSelector(t))).filter(drawn);

/** The target's element, or null while it is not drawn yet. */
export const findTarget = (t: NeedsTarget, root: ParentNode = document): HTMLElement | null =>
  (targetsOnScreen(t, root)[0] as HTMLElement | undefined) ?? null;

/** A box on screen, in CSS pixels. */
export interface ScreenBox { left: number; top: number; right: number; bottom: number }

/**
 * The part of a box a scroller shows: clipped to each scrolling ancestor's box, so the outline
 * never draws past a sheet that has scrolled its target away (a place visit at 1280 by 800). A
 * target scrolled wholly out of view keeps a line at the scroller's edge nearest it.
 */
export function clipToScrollers(box: ScreenBox, scrollers: readonly ScreenBox[]): ScreenBox {
  let b = { ...box };
  for (const s of scrollers) {
    const top = Math.min(Math.max(b.top, s.top), s.bottom), bottom = Math.max(Math.min(b.bottom, s.bottom), s.top);
    const left = Math.min(Math.max(b.left, s.left), s.right), right = Math.max(Math.min(b.right, s.right), s.left);
    b = { left, top, right, bottom };
  }
  return b;
}

/** The element's ancestors that may scroll (overflow auto or scroll). Read once per target, as style reads each frame cost a forced restyle. */
export function scrollingAncestors(el: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  const scrolls = (o: string) => o === "auto" || o === "scroll";
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const { overflowY, overflowX } = getComputedStyle(p);
    if (scrolls(overflowY) || scrolls(overflowX)) out.push(p);
  }
  return out;
}

/** The boxes of those ancestors that have more to show now. */
export function scrollerBoxes(ancestors: readonly HTMLElement[]): ScreenBox[] {
  return ancestors
    .filter((p) => p.scrollHeight > p.clientHeight || p.scrollWidth > p.clientWidth)
    .map((p) => { const r = p.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; });
}

/**
 * The chip pressed (cold playtest 11, should fix 7: "press Carry on" on the chip did nothing a
 * player could see, so Carry on took two clicks). A target that is one button (Carry on, Play,
 * Next season, a Close) is pressed, as the chip's words say; a choice (answers, deals, a visit)
 * gets the focus, on its card's heading, so the chip never picks an answer.
 */
export function goToTarget(t: NeedsTarget): void {
  if (t.kind === "answers" || t.kind === "visit") { focusTarget(t); return; }
  findTarget(t)?.click();
}

/** Move the focus to a target (a card's heading for a card, else the button itself) and bring the target into view. */
export function focusTarget(t: NeedsTarget): void {
  const el = findTarget(t);
  if (!el) return;
  const card = t.kind === "answers" || t.kind === "carryOn" || t.kind === "visit" ? el.closest("[data-needs-card]") : null;
  const headId = card?.getAttribute("aria-labelledby");
  const head = headId ? document.getElementById(headId) : null;
  if (head && !head.hasAttribute("tabindex")) head.setAttribute("tabindex", "-1");
  const to = head ?? el;
  to.focus({ preventScroll: true });
  // the target itself is brought into view, not only the heading: deals scrolled up out of a long term report come back
  el.scrollIntoView({ block: "nearest" });
}
