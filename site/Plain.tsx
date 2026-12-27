import { useEffect, useRef } from "react";
import markup from "./demos/plain.html?raw";
import { start } from "./demos/plain.js";

/** The sample without React, let run in this page. */
export function Plain() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.innerHTML = markup;
    return start(canvas);
  }, []);
  return <div ref={ref} className="canvas plain" />;
}
