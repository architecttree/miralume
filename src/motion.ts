/**
 * Motion: what leaves the screen stays for its closing animation. The
 * animations themselves are CSS (styles.css); here is only what CSS cannot
 * do, keeping something on screen after it was taken off the page.
 */

/** How long the sight takes to leave, as `sight-out` in styles.css. */
export const SIGHT_LEAVE_MS = 240;
/** How long the sight waits, leaving, for its leader line's text to be
 * taken back (`.target-sight.leaving.with-leader`). */
export const SIGHT_LEADER_WAIT_MS = 140;
/** How long the sight's leader line takes to leave: the text taken back,
 * the line drawn in, the dot out (`.sight-leader.leaving`). */
export const LEADER_LEAVE_MS = 300;
/** How long the sight's menus take to leave, as `sight-chip-out`,
 * `sight-wire-out`, `sight-pop-out` and `sight-sheet-out`. */
export const SIGHT_MENU_LEAVE_MS = 180;

/** How long a panel at the canvas's side takes to fold, as `dock-fold`. */
export const DOCK_FOLD_MS = 200;

/** Whether things may move: not when the OS asks for less motion, and not
 * where that cannot be asked (tests in jsdom). */
export function motionAllowed(): boolean {
  if (typeof window.matchMedia !== "function") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Keeps `node`, which is about to be taken off the page, in its place for
 * `ms` more, with the class `leaving` for CSS to animate. By then it is only
 * a picture: not read aloud, not pressable or focusable. Called just before
 * the removal; when the node then stays after all nothing is done. When it
 * is not the node itself but an element round it that is taken off, that is
 * `within`, and the node stays in that one's place. */
export function leaveGhost(node: Element, ms: number, within: Element = node) {
  const parent = within.parentNode;
  if (!node.isConnected || !parent) return;
  const next = within.nextSibling;
  // Taken off the page, a list forgets how far it was scrolled.
  const scrolled: [Element, number][] = [];
  node.querySelectorAll("*").forEach((child) => {
    if (child.scrollTop > 0) scrolled.push([child, child.scrollTop]);
  });
  // After the removal, before the browser paints.
  queueMicrotask(() => {
    if (within.isConnected || !parent.isConnected) return;
    node.classList.add("leaving");
    node.setAttribute("aria-hidden", "true");
    node.setAttribute("inert", "");
    node.removeAttribute("id");
    node
      .querySelectorAll("[id]")
      .forEach((child) => child.removeAttribute("id"));
    parent.insertBefore(node, next?.parentNode === parent ? next : null);
    for (const [child, top] of scrolled) child.scrollTop = top;
    window.setTimeout(() => node.remove(), ms);
  });
}
