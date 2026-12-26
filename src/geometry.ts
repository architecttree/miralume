/** Where the sight on something goes, in pixels of the canvas. Pure. */

export type SightGeometry = {
  cx: number;
  cy: number;
  /** The ring's radius. */
  r: number;
  /** The radius of the 270-degree arc outside the ring: draw more round
   * the sight outside this. */
  arc: number;
  /** Whether the ring (and its arc) is drawn: not when it is bigger than
   * the canvas, zoomed in on the node. */
  ring: boolean;
  /** The size of the two buttons. */
  size: number;
  /** The middle of the button that adds relationships. */
  right: { x: number; y: number };
  /** The middle of the button that adds attributes. */
  left: { x: number; y: number };
};

/** The ring is never smaller than this, so that the buttons on it stay
 * clear of a small node. */
export const MIN_RADIUS = 52;
/** The ring round a port's handle: about 56 px across. */
export const PORT_RADIUS = 28;
/** How far the ring stands off the corners of the node. */
const MARGIN = 14;
/** How far the 270-degree arc is outside the ring. */
export const ARC_GAP = 16;
const EDGE = 8;

/** The sight around `rect` (on screen, relative to the canvas) on a canvas
 * of `view`: its ring circles the node's corners, its buttons sit on the
 * ring at 3 and 9 o'clock. When the ring would not fit on the canvas it is
 * left out and the buttons are brought onto the canvas. A button that
 * would lie on one of `avoid` moves up off it. */
export function sightGeometry(
  rect: { x: number; y: number; w: number; h: number },
  view: { w: number; h: number },
  narrow = false,
  avoid: { x: number; y: number; w: number; h: number }[] = [],
  port = false,
): SightGeometry {
  const g = placeSight(rect, view, narrow, port);
  // Off what lies over the canvas (the + button), straight up.
  const clear = (p: { x: number; y: number }) => {
    const half = g.size / 2;
    let { y } = p;
    for (const a of avoid)
      if (
        p.x + half > a.x &&
        p.x - half < a.x + a.w &&
        y + half > a.y &&
        y - half < a.y + a.h
      )
        y = a.y - half - EDGE;
    return { x: p.x, y };
  };
  return { ...g, right: clear(g.right), left: clear(g.left) };
}

function placeSight(
  rect: { x: number; y: number; w: number; h: number },
  view: { w: number; h: number },
  narrow: boolean,
  port: boolean,
): SightGeometry {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const r = port
    ? Math.max(Math.hypot(rect.w, rect.h) / 2 + 6, PORT_RADIUS)
    : Math.max(Math.hypot(rect.w, rect.h) / 2 + MARGIN, MIN_RADIUS);
  const size = narrow ? 44 : 34;
  const arc = r + ARC_GAP;
  const ring =
    view.w <= 0 || view.h <= 0 || (2 * arc <= view.w && 2 * arc <= view.h);
  if (ring)
    return {
      cx,
      cy,
      r,
      arc,
      ring,
      size,
      right: { x: cx + r, y: cy },
      left: { x: cx - r, y: cy },
    };
  const half = size / 2 + EDGE;
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(Math.max(v, lo), Math.max(lo, hi));
  const y = clamp(cy, half, view.h - half);
  return {
    cx,
    cy,
    r,
    arc,
    ring,
    size,
    right: { x: clamp(cx + r, half, view.w - half), y },
    left: { x: clamp(cx - r, half, view.w - half), y },
  };
}

/** The 270-degree arc outside the ring, as an SVG path: open at the bottom
 * right, from 10 to 100 degrees clockwise from 3 o'clock (the user's
 * choice), so it runs from 100 degrees round to 370. */
export function arcPath(cx: number, cy: number, radius: number): string {
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${round(cx + Math.cos(a) * radius)} ${round(cy + Math.sin(a) * radius)}`;
  };
  return `M${at(100)}A${round(radius)} ${round(radius)} 0 1 1 ${at(370)}`;
}

const round = (v: number) => Math.round(v * 10) / 10;

/** One item of the menu wired to a button. */
export type RailItem = {
  /** Where the item's terminal is: its chip starts there. */
  x: number;
  y: number;
  /** The wire from the button to the terminal, with right angles. */
  path: string;
  /** The wire's length, for drawing it out. */
  length: number;
};

/** How far apart the items are. */
export const RAIL_STEP = 44;
/** From the button's edge to the bus, and from the bus to the terminals. */
const TRUNK = 46;
const BRANCH = 38;
/** Room kept for a chip beside its terminal. */
const CHIP = 150;

/** Lays out `count` items wired to the button at `right` (of `size`): a
 * trunk out of the button, a bus across, and a branch to each item, all
 * at right angles. When the canvas has no
 * room on the side it should go (`prefer`), they come out of the ring's
 * other side instead, away from the node. */
export function railLayout(
  right: { x: number; y: number },
  left: { x: number; y: number },
  size: number,
  count: number,
  view: { w: number; h: number },
  prefer: "right" | "left" = "right",
): { side: "right" | "left"; items: RailItem[] } {
  const reach = size / 2 + TRUNK + BRANCH + CHIP;
  const fitsRight = view.w <= 0 || right.x + reach <= view.w;
  const fitsLeft = view.w <= 0 || left.x - reach >= 0;
  const chosen =
    prefer === "right"
      ? fitsRight || !fitsLeft
        ? "right"
        : "left"
      : fitsLeft || !fitsRight
        ? "left"
        : "right";
  const button = chosen === "right" ? right : left;
  const dir = chosen === "right" ? 1 : -1;
  const start = button.x + (dir * size) / 2;
  const bus = start + dir * TRUNK;
  const end = bus + dir * BRANCH;
  let top = button.y - ((count - 1) * RAIL_STEP) / 2;
  if (view.h > 0) {
    const span = (count - 1) * RAIL_STEP;
    top = Math.min(Math.max(top, 24), Math.max(24, view.h - 24 - span));
  }
  const items = Array.from({ length: count }, (_, i) => {
    const y = top + i * RAIL_STEP;
    return {
      x: round(end),
      y: round(y),
      path: `M${round(start)} ${round(button.y)}H${round(bus)}V${round(y)}H${round(end)}`,
      length: Math.round(TRUNK + Math.abs(y - button.y) + BRANCH),
    };
  });
  return { side: chosen, items };
}

/** Where a panel of `size` wired to the left button goes: left of the
 * ring, else right of it, else below or above it, else wherever it is
 * most on the canvas. `x`, `y` are its top left; `wire` runs from the
 * button to the panel at right angles. */
export function panelPlace(
  g: SightGeometry,
  size: { w: number; h: number },
  view: { w: number; h: number },
): {
  side: "left" | "right" | "below" | "above";
  x: number;
  y: number;
  wire: string;
} {
  const gap = 30;
  const half = g.size / 2;
  const known = view.w > 0 && view.h > 0;
  const clampX = (x: number) =>
    known
      ? Math.min(Math.max(x, EDGE), Math.max(EDGE, view.w - size.w - EDGE))
      : x;
  const clampY = (y: number) =>
    known
      ? Math.min(Math.max(y, EDGE), Math.max(EDGE, view.h - size.h - EDGE))
      : y;
  const level = clampY(g.left.y - size.h / 2);
  const mid = level + size.h / 2;
  const leftX = g.left.x - half - gap - size.w;
  const rightX = g.right.x + half + gap;
  const outer = g.arc + 12;
  const belowY = g.cy + outer;
  const aboveY = g.cy - outer - size.h;
  const fitsX = (x: number) =>
    !known || (x >= EDGE && x + size.w <= view.w - EDGE);
  const fitsY = (y: number) =>
    !known || (y >= EDGE && y + size.h <= view.h - EDGE);
  const r = (v: number) => round(v);
  if (fitsX(leftX)) {
    const end = leftX + size.w;
    return {
      side: "left",
      x: r(leftX),
      y: r(level),
      wire: `M${r(g.left.x - half)} ${r(g.left.y)}H${r(end + gap / 2)}V${r(mid)}H${r(end)}`,
    };
  }
  if (fitsX(rightX)) {
    return {
      side: "right",
      x: r(rightX),
      y: r(level),
      wire: `M${r(g.right.x + half)} ${r(g.right.y)}H${r(rightX - gap / 2)}V${r(mid)}H${r(rightX)}`,
    };
  }
  const x = clampX(g.cx - size.w / 2);
  const down = fitsY(belowY) || !fitsY(aboveY);
  const y = down ? clampY(belowY) : clampY(aboveY);
  const edge = down ? y : y + size.h;
  return {
    side: down ? "below" : "above",
    x: r(x),
    y: r(y),
    // Out of the left button, round the ring, into the panel's edge.
    wire: `M${r(g.left.x - half)} ${r(g.left.y)}H${r(Math.min(g.left.x - half - 12, x + 20))}V${r(edge)}`,
  };
}
