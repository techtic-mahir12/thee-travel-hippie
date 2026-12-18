/**
 * "The guide never blocks a button" (spec M7), made checkable.
 *
 * Returns true when `rect` (the guide's bubble) would cover something the visitor needs: a control or a block of
 * text inside <main>. Map artwork inside an <svg> is ignored on purpose: the city and neighborhood maps are
 * interactive edge to edge and can be panned, so treating every zone as a blocker would silence the guide there.
 * The same rule is asserted by eval/tests/responsive.spec.ts.
 */
const CONTROLS = ["a[href]", "button", "input", "select", "textarea", '[role="button"]', '[tabindex]:not([tabindex="-1"])'];
const TEXT = ["p", "h1", "h2", "h3", "dt", "dd", "label"];

const MARGIN = 8;

/** `text: false` checks controls only (used for Mabel herself; the bubble also avoids text). */
export function coversContent(
  rect: DOMRect,
  { text = true }: { text?: boolean } = {},
  root: ParentNode | null = document.getElementById("main"),
): boolean {
  if (!root || rect.width === 0 || rect.height === 0) return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const selector = (text ? [...CONTROLS, ...TEXT] : CONTROLS).join(",");
  for (const el of root.querySelectorAll<HTMLElement>(selector)) {
    if (el.closest("svg") || el.closest("[data-guide]")) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue; // off screen
    const overlaps =
      r.left < rect.right + MARGIN &&
      r.right > rect.left - MARGIN &&
      r.top < rect.bottom + MARGIN &&
      r.bottom > rect.top - MARGIN;
    if (overlaps && getComputedStyle(el).visibility !== "hidden") return true;
  }
  return false;
}
