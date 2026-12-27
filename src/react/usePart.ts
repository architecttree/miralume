import { useLayoutEffect, useRef, type RefObject } from "react";

/** One of the library's parts, made in an element as it is put on the page
 * and told of each render after that. */
export function usePart<E extends Element, O extends object>(
  Part: new (
    el: E,
    options: O,
  ) => { update(options: O): void; destroy?(within?: Element): void },
  options: O,
): RefObject<E | null> {
  const el = useRef<E>(null);
  const latest = useRef(options);
  const part = useRef<InstanceType<typeof Part>>(null);
  // Before the one that makes it, which has the latest options already.
  useLayoutEffect(() => {
    latest.current = options;
    part.current?.update(options);
  });
  useLayoutEffect(() => {
    const at = el.current;
    if (!at) return;
    const made = new Part(at, latest.current);
    part.current = made;
    return () => {
      part.current = null;
      made.destroy?.(at);
    };
  }, [Part]);
  return el;
}
