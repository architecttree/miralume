/** Motion for React: what React takes off the page stays for its closing
 * animation. */
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { leaveGhost, motionAllowed } from "../motion.ts";

export { leaveGhost, motionAllowed };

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
