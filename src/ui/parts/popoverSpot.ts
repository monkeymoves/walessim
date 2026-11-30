// Where a pop-out card sits on screen (the source card, design-system 4.5). It hangs from the
// thing that opened it but always lands wholly inside the window, so a card opened from a
// scrolling panel is never cut off by the panel's edge or pushes the panel sideways. Above the
// opener when it fits, else below, else pinned to the window and scrolled inside.

export interface Box { left: number; top: number; width: number; height: number }
export interface Spot { left: number; top: number; maxHeight: number }

/** The gap from the window's edge and from the opener, in px. */
export const POPOVER_MARGIN = 8;

/** Where a card of `size` goes for an opener at `anchor`, in a window of `view` (all in px). */
export function popoverSpot(anchor: Box, size: { width: number; height: number }, view: { width: number; height: number }): Spot {
  const m = POPOVER_MARGIN;
  const maxHeight = Math.max(0, view.height - 2 * m);
  const h = Math.min(size.height, maxHeight);
  const left = clamp(anchor.left, m, view.width - size.width - m);
  const above = anchor.top - m - h;
  const below = anchor.top + anchor.height + m;
  const top = above >= m ? above : below + h <= view.height - m ? below : clamp(below, m, view.height - h - m);
  return { left, top, maxHeight };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(v, Math.max(lo, hi)));
}

/**
 * Places `card` (position: fixed) by its opener and keeps it there while the page scrolls or
 * the window resizes. Returns the function that stops following.
 */
export function followAnchor(anchor: HTMLElement, card: HTMLElement): () => void {
  let frame = 0;
  const place = () => {
    frame = 0;
    card.style.left = "0px";
    card.style.top = "0px";
    card.style.maxHeight = "";
    // a transformed ancestor moves a fixed box's origin: measure it and take it off
    const origin = card.getBoundingClientRect();
    const spot = popoverSpot(anchor.getBoundingClientRect(), origin, { width: window.innerWidth, height: window.innerHeight });
    card.style.maxHeight = `${spot.maxHeight}px`;
    card.style.left = `${spot.left - origin.left}px`;
    card.style.top = `${spot.top - origin.top}px`;
  };
  const later = () => { if (!frame) frame = requestAnimationFrame(place); };
  place();
  window.addEventListener("resize", later);
  window.addEventListener("scroll", later, true);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", later);
    window.removeEventListener("scroll", later, true);
  };
}
