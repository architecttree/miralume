import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

/** The height of one place on the drum, in pixels (styles.css). */
const ITEM = 30;

/** A reel like a slot machine's (of types, or of the ends of a
 * connection): wheel, swipe and the arrow keys turn it one place at a time
 * (scroll snapping); the place in the window is the one chosen. A place
 * marked `bad` is red, and so is the window while it is chosen. */
export function Drum({
  label,
  items,
  index,
  onChange,
}: {
  label: string;
  items: { key: string; label: string; bad?: boolean }[];
  index: number;
  onChange: (index: number) => void;
}) {
  const id = useId();
  const reel = useRef<HTMLDivElement>(null);
  /** Where the reel is, in places, as it turns. */
  const [pos, setPos] = useState(index);
  const turning = useRef(false);
  /** The place the reel is gliding to after a key or a tap: the places it
   * passes on the way are not chosen (they undid quick key presses). */
  const aiming = useRef<number | null>(null);

  useEffect(() => {
    const el = reel.current;
    if (el) el.scrollTop = index * ITEM;
    // Only on the first draw: later the reel turns to the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const el = reel.current;
    if (turning.current) {
      turning.current = false;
      return;
    }
    if (el && typeof el.scrollTo === "function") {
      aiming.current = index;
      el.scrollTo({ top: index * ITEM, behavior: "smooth" });
    } else setPos(index);
  }, [index]);

  return (
    <div
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${id}-${index}`}
      tabIndex={0}
      className={`sight-drum${items[index]?.bad ? " sight-drum-bad" : ""}`}
      onKeyDown={(event) => {
        const step =
          event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        onChange(Math.min(Math.max(index + step, 0), items.length - 1));
      }}
    >
      <div className="sight-drum-window" aria-hidden="true" />
      <div
        ref={reel}
        className="sight-drum-reel"
        // A finger or the wheel takes the reel over.
        onPointerDown={() => (aiming.current = null)}
        onTouchStart={() => (aiming.current = null)}
        onWheel={() => (aiming.current = null)}
        onScroll={(event) => {
          const p = event.currentTarget.scrollTop / ITEM;
          setPos(p);
          if (aiming.current !== null) {
            if (Math.abs(p - aiming.current) < 0.05) aiming.current = null;
            return;
          }
          const at = Math.min(Math.max(Math.round(p), 0), items.length - 1);
          if (at !== index) {
            turning.current = true;
            onChange(at);
          }
        }}
      >
        {items.map((item, i) => (
          <div
            key={item.key}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === index}
            className={`sight-drum-item${item.bad ? " sight-drum-item-bad" : ""}`}
            style={
              { "--k": Math.max(-3, Math.min(3, i - pos)) } as CSSProperties
            }
            onClick={() => onChange(i)}
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
