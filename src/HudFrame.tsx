import { useLayoutEffect, useRef, useState } from "react";

/* The frame of a floating side panel: corners cut on a slant, a thin line
 * all round (the slants too, which a CSS border would lose to the
 * clip-path), and a thick glowing line on the side of the screen's edge. */

/** How far a corner is cut: the same open and closed, so that a corner
 * keeps its shape as the panel opens. */
const CUT = 10;
/** The height of the tabs' strip, under which the open panel's line runs. */
const HEAD = 40;

export function HudFrame({
  side,
  open,
}: {
  /** The side of the screen's edge; "bottom" for a phone's sheet. */
  side: "left" | "right" | "bottom";
  open: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const measure = () =>
      setSize((now) => {
        const next = { w: parent.clientWidth, h: parent.clientHeight };
        return now.w === next.w && now.h === next.h ? now : next;
      });
    // Measured here as the panel opens or closes, before the paint: the
    // observer tells a frame later, and the frame of the open panel would
    // be drawn once more over the closed one.
    measure();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [open]);
  const { w, h } = size;
  const c = CUT;
  // Drawn for the left panel; the right one is its mirror image. A sheet
  // has the left panel's corners, its thick line along the bottom.
  const x = (v: number) => (side === "right" ? w - v : v);
  const points = (list: [number, number][]) =>
    list.map(([px, py]) => `${x(px)},${py}`).join(" ");
  const gradient = `hud-fade-${side}`;
  return (
    <svg
      ref={ref}
      className="hud-frame"
      width={w}
      height={h}
      aria-hidden="true"
      focusable="false"
    >
      {w > 0 && h > 0 && (
        <>
          <defs>
            <linearGradient
              id={gradient}
              x1={side === "right" ? 1 : 0}
              x2={side === "right" ? 0 : 1}
            >
              <stop offset="0" style={{ stopColor: "var(--neon)" }} />
              <stop
                offset="1"
                style={{ stopColor: "var(--neon)", stopOpacity: 0 }}
              />
            </linearGradient>
          </defs>
          <polygon
            className="hud-outline"
            points={points([
              [c, 0],
              [w, 0],
              [w, h - c],
              [w - c, h],
              [0, h],
              [0, c],
            ])}
          />
          {open && side !== "bottom" && (
            <line
              x1={0}
              y1={HEAD}
              x2={w}
              y2={HEAD}
              stroke={`url(#${gradient})`}
            />
          )}
          <polyline
            className="hud-bracket"
            points={points([
              [w - 22, 6],
              [w - 6, 6],
              [w - 6, 22],
            ])}
          />
          <polyline
            className="hud-edge"
            points={points(
              side === "bottom"
                ? [
                    [0, h],
                    [w - c, h],
                    [w, h - c],
                    [w, h - c - 28],
                  ]
                : [
                    [c + 28, 0],
                    [c, 0],
                    [0, c],
                    [0, h],
                  ],
            )}
          />
        </>
      )}
    </svg>
  );
}

/** A sheet from the bottom of a phone's screen in the panels' frame
 *: corners cut like the left panel's, inset from the screen's
 * edges so that all four lines show. */
export function HudSheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="hud-sheet">
      <HudFrame side="bottom" open />
      {children}
    </div>
  );
}
