import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HudSheet } from "./HudFrame.tsx";
import { motionAllowed, SIGHT_MENU_LEAVE_MS, useLeaveGhost } from "./motion.ts";

/** On a phone, a menu comes up from the bottom over the whole screen (the
 * canvas's own buttons and the + button stay under it); tapping beside it
 * folds it. */
export function Sheet({
  sheet,
  onClose,
  children,
  clear = false,
}: {
  sheet: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: React.ReactNode;
  /** The canvas above it is not dimmed (a panel that draws on
   * it). */
  clear?: boolean;
}) {
  // Closed, it slides back down.
  const leave = useLeaveGhost<HTMLDivElement>(
    SIGHT_MENU_LEAVE_MS,
    motionAllowed,
  );
  const fit = useVisualViewport();
  const [themed] = useState(pageHasColors);
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      sheet.current = el;
      leave(el);
      fit(el);
    },
    [sheet, leave, fit],
  );
  return createPortal(
    <div
      ref={setRef}
      className={`sight-sheet-backdrop${themed ? " sight-sheet-backdrop-themed" : ""}${clear ? " sight-sheet-backdrop-clear" : ""}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <HudSheet>{children}</HudSheet>
    </div>,
    document.body,
  );
}

/** Whether the page itself, not only a canvas on it, has miralume's colors:
 * its own future look, or an app's that sets the same variables. */
function pageHasColors() {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--neon")
      .trim() !== ""
  );
}

/** Keeps an element over the part of the page the browser shows: iPhone
 * Safari's bottom bar lies over the bottom of a fixed `inset: 0` box, which
 * hid all but the top of a sheet. Follows the bars and the keyboard
 * as they come and go. Returns a ref callback. */
function useVisualViewport() {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((el: HTMLElement | null) => {
    stop.current?.();
    stop.current = null;
    const viewport = window.visualViewport;
    if (!el || !viewport) return;
    const fit = () => {
      el.style.top = `${viewport.offsetTop}px`;
      el.style.height = `${viewport.height}px`;
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    stop.current = () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);
}
