import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motionAllowed, SIGHT_MENU_LEAVE_MS } from "../motion.ts";
import { fitVisualViewport, pageHasColors, sheetClass } from "../Sheet.ts";
import { HudSheet } from "./HudFrame.tsx";
import { useLeaveGhost } from "./motion.ts";

/** On a phone, a menu comes up from the bottom over the whole screen (the
 * canvas's own buttons and the + button stay under it); tapping beside it
 * folds it. The elements are React's own, as what is in them is: it goes
 * on showing as the sheet slides away. */
export function Sheet({
  sheet,
  onClose,
  children,
  clear = false,
}: {
  sheet: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: React.ReactNode;
  /** The canvas above it is not dimmed (a panel that draws on it). */
  clear?: boolean;
}) {
  // Closed, it slides back down.
  const leave = useLeaveGhost<HTMLDivElement>(
    SIGHT_MENU_LEAVE_MS,
    motionAllowed,
  );
  const unfit = useRef<(() => void) | null>(null);
  const [themed] = useState(pageHasColors);
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      sheet.current = el;
      leave(el);
      unfit.current?.();
      unfit.current = el && fitVisualViewport(el);
    },
    [sheet, leave],
  );
  return createPortal(
    <div
      ref={setRef}
      className={sheetClass(themed, clear)}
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
