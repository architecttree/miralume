/**
 * Motion: what leaves the screen stays for its closing animation. The
 * animations themselves are CSS (styles.css); here is only what CSS cannot
 * do, keeping something on screen after React has let go of it.
 */
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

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

/** Whether things may move: not when the OS asks for less motion, and not
 * where that cannot be asked (tests in jsdom). */
export function motionAllowed(): boolean {
  if (typeof window.matchMedia !== "function") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Keeps `node`, which React is about to take off the page, in its place
 * for `ms` more, with the class `leaving` for CSS to animate. By then it
 * is only a picture: not read aloud, not pressable or focusable, and
 * React no longer knows it. Called before the removal (from an effect's
 * cleanup); when the node then stays after all (StrictMode runs effects
 * twice in development) nothing is done. */
export function leaveGhost(node: Element, ms: number) {
  const parent = node.parentNode;
  if (!node.isConnected || !parent) return;
  const next = node.nextSibling;
  // Taken off the page, a list forgets how far it was scrolled.
  const scrolled: [Element, number][] = [];
  node.querySelectorAll("*").forEach((child) => {
    if (child.scrollTop > 0) scrolled.push([child, child.scrollTop]);
  });
  // After React's removal, before the browser paints.
  queueMicrotask(() => {
    if (node.isConnected || !parent.isConnected) return;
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

/** A ref for an element that stays for `ms` (see `leaveGhost`) when its
 * component is taken off the screen and `when()` holds then. */
export function useLeaveGhost<T extends Element>(
  ms: number,
  when: () => boolean = motionAllowed,
) {
  // Not a ref object: the element is read as the component goes.
  const [box] = useState<{ node: T | null }>(() => ({ node: null }));
  const ref = useCallback(
    (node: T | null) => {
      if (node) box.node = node;
    },
    [box],
  );
  useLayoutEffect(
    () => () => {
      if (box.node && when()) leaveGhost(box.node, ms);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as it goes
    [],
  );
  return ref;
}

export type Presence = "open" | "closing" | "closed";

/** `open` with the time to close: "closing" for `ms` after `open` turns
 * false (when things may move), for a closing animation in CSS. */
export function usePresence(open: boolean, ms: number): Presence {
  const [closing, setClosing] = useState(false);
  const [was, setWas] = useState(open);
  if (was !== open) {
    setWas(open);
    setClosing(!open && motionAllowed());
  }
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setClosing(false), ms);
    return () => window.clearTimeout(timer);
  }, [closing, ms]);
  return open ? "open" : closing ? "closing" : "closed";
}
