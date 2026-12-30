import { useEffect, useRef } from "react";

/** A sample without React, let run in this page. Both never change. */
export function Plain({
  markup,
  start,
  tall = false,
}: {
  tall?: boolean;
  markup: string;
  start: (canvas: HTMLElement) => (() => void) | void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.innerHTML = markup;
    const stop = start(canvas);
    return () => stop?.();
  }, [markup, start]);
  return <div ref={ref} className={`canvas plain${tall ? " tall" : ""}`} />;
}
